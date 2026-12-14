import asyncio
import os
import re
import time
from datetime import datetime, timedelta, timezone
from typing import Optional
import edge_tts
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response
from google import genai
from google.genai import types
from pydantic import BaseModel

load_dotenv()

app = FastAPI(title="Smart Soil AI Assistant API", version="1.5.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

WIB = timezone(timedelta(hours=7))

# Karakter suara wanita lebih muda, ekspresif, jernih, dan tempo natural
VOICE_ID = "id-ID-GadisNeural"
VOICE_RATE = "+2%"
VOICE_PITCH = "+4Hz"
ESP32_LIVE_TIMEOUT_SEC = 30

# Singleton client & cache model agar respons Gemini instan tanpa scan ulang
genai_client: Optional[genai.Client] = None
cached_model_name: Optional[str] = None

# Cache audio + in-flight deduplication (pre-warm otomatis begitu AI selesai menjawab)
audio_cache: dict[str, bytes] = {}
audio_inflight: dict[str, asyncio.Task] = {}
MAX_CACHE_ITEMS = 60

EMOJI_PATTERN = re.compile(
    "["
    "\U0001F1E0-\U0001F1FF"
    "\U0001F300-\U0001F5FF"
    "\U0001F600-\U0001F64F"
    "\U0001F680-\U0001F6FF"
    "\U0001F700-\U0001F77F"
    "\U0001F780-\U0001F7FF"
    "\U0001F800-\U0001F8FF"
    "\U0001F900-\U0001F9FF"
    "\U0001FA00-\U0001FAFF"
    "\u2600-\u27BF"
    "\u2300-\u23FF"
    "\u2B50\u2B55\u200D\uFE0F"
    "]+",
    flags=re.UNICODE,
)


class TelemetryPayload(BaseModel):
    device_id: str = "esp32s3-soil-node"
    soil_moisture: float
    temperature: float
    humidity: float
    pressure: float
    light_lux: float


class AskPayload(BaseModel):
    question: str = "Bagaimana kondisi tanah tanaman saya sekarang dan apa saran perawatannya?"
    telemetry: Optional[TelemetryPayload] = None
    is_simulation: bool = False


class TTSPayload(BaseModel):
    text: str


latest_data = {
    "status": "Menunggu data pertama dari ESP32-S3",
    "timestamp_wib": None,
    "last_seen_epoch": 0.0,
    "telemetry": None,
}


def get_genai_client() -> genai.Client:
    global genai_client
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        raise HTTPException(
            status_code=500,
            detail="GEMINI_API_KEY belum terbaca di file backend/.env",
        )
    if genai_client is None:
        genai_client = genai.Client(api_key=api_key)
    return genai_client


def is_esp32_online() -> bool:
    if latest_data["telemetry"] is None:
        return False
    return (time.time() - latest_data["last_seen_epoch"]) <= ESP32_LIVE_TIMEOUT_SEC


def strip_emojis(text: str) -> str:
    return EMOJI_PATTERN.sub("", text)


def clean_text_for_tts(raw_text: str) -> str:
    text = strip_emojis(raw_text)
    text = re.sub(r"```[\s\S]*?```", "", text)
    text = re.sub(r"[*#_`~|]", "", text)
    text = re.sub(r"[•▪▸►]", ", ", text)
    # Normalisasi angka desimal titik & koma agar tidak menimbulkan jeda aneh
    text = re.sub(r"(\d+)[.,]0\b", r"\1", text)
    text = re.sub(r"(\d+)[.,](\d+)", r"\1 koma \2", text)
    text = re.sub(r"°C", " derajat Celsius", text, flags=re.IGNORECASE)
    text = re.sub(r"%", " persen", text)
    text = re.sub(r"\bhPa\b", " hektopaskal", text, flags=re.IGNORECASE)
    text = re.sub(r"\blux\b", " luks", text, flags=re.IGNORECASE)
    text = text.replace("ESP32-S3", "ESP 32 S 3")
    text = re.sub(r"(\d+)\s*[–-]\s*(\d+)", r"\1 sampai \2", text)
    text = re.sub(r"\n+", " ", text)
    text = re.sub(r"\s{2,}", " ", text)
    text = re.sub(r"([,.])\s*([,.])+", r"\1 ", text)
    return text.strip(" ,")


def generate_ai_reply_sync(system_prompt: str, user_prompt: str) -> tuple[str, str]:
    global cached_model_name
    client = get_genai_client()

    # Jika model tercepat sudah ditemukan sebelumnya, langsung pakai tanpa uji ulang
    if cached_model_name:
        try:
            response = client.models.generate_content(
                model=cached_model_name,
                config=types.GenerateContentConfig(
                    system_instruction=system_prompt,
                    temperature=0.65,
                ),
                contents=user_prompt,
            )
            return strip_emojis(response.text).strip(), cached_model_name
        except Exception:
            cached_model_name = None

    candidates = [
        "models/gemini-3.1-flash-lite",
        "gemini-2.5-flash-lite",
        "gemini-2.5-flash",
        "gemini-2.0-flash",
    ]
    try:
        for m in client.models.list():
            name = getattr(m, "name", "")
            if (
                name
                and "flash" in name.lower()
                and not any(x in name.lower() for x in ["embedding", "tts", "image", "audio", "robotics"])
                and name not in candidates
            ):
                candidates.append(name)
    except Exception:
        pass

    last_error = None
    for model_name in candidates:
        try:
            response = client.models.generate_content(
                model=model_name,
                config=types.GenerateContentConfig(
                    system_instruction=system_prompt,
                    temperature=0.65,
                ),
                contents=user_prompt,
            )
            cached_model_name = model_name
            return strip_emojis(response.text).strip(), model_name
        except Exception as e:
            last_error = e
            continue

    raise RuntimeError(f"Semua kandidat model gagal. Error terakhir: {last_error}")


async def _synthesize_edge_tts(spoken_text: str) -> bytes:
    t0 = time.time()
    communicate = edge_tts.Communicate(
        text=spoken_text,
        voice=VOICE_ID,
        rate=VOICE_RATE,
        pitch=VOICE_PITCH,
    )
    chunks = []
    async for chunk in communicate.stream():
        if chunk["type"] == "audio":
            chunks.append(chunk["data"])

    audio_bytes = b"".join(chunks)
    if not audio_bytes:
        raise RuntimeError("Server Edge TTS mengembalikan audio kosong.")

    if len(audio_cache) >= MAX_CACHE_ITEMS:
        audio_cache.pop(next(iter(audio_cache)))
    audio_cache[spoken_text] = audio_bytes
    print(f"[TTS OK] {VOICE_ID} ({len(audio_bytes)} bytes, {time.time() - t0:.2f}s)")
    return audio_bytes


async def get_or_create_tts_bytes(raw_text: str) -> bytes:
    spoken_text = clean_text_for_tts(raw_text)
    if not spoken_text:
        raise HTTPException(status_code=400, detail="Teks suara kosong")

    if spoken_text in audio_cache:
        return audio_cache[spoken_text]

    task = audio_inflight.get(spoken_text)
    if task is None:
        task = asyncio.create_task(_synthesize_edge_tts(spoken_text))
        audio_inflight[spoken_text] = task

    try:
        return await task
    finally:
        if audio_inflight.get(spoken_text) is task:
            audio_inflight.pop(spoken_text, None)


async def _prewarm_tts_safe(raw_text: str):
    try:
        await get_or_create_tts_bytes(raw_text)
    except Exception as e:
        print(f"[TTS PREWARM WARN] {e}")


@app.get("/")
def root():
    return {
        "service": "Smart Soil AI Assistant Backend",
        "status": "online",
        "ai_ready": bool(os.getenv("GEMINI_API_KEY")),
        "neural_tts_ready": True,
        "voice": VOICE_ID,
        "cached_model": cached_model_name,
        "esp32_online": is_esp32_online(),
        "time_wib": datetime.now(WIB).strftime("%Y-%m-%d %H:%M:%S"),
    }


@app.post("/api/telemetry")
def receive_telemetry(payload: TelemetryPayload):
    now_wib = datetime.now(WIB).strftime("%Y-%m-%d %H:%M:%S")
    latest_data["status"] = "active"
    latest_data["timestamp_wib"] = now_wib
    latest_data["last_seen_epoch"] = time.time()
    latest_data["telemetry"] = payload.model_dump()
    print(
        f"[{now_wib} WIB] LIVE ESP32 {payload.device_id} -> "
        f"Tanah: {payload.soil_moisture}% | Suhu: {payload.temperature}C | Lux: {payload.light_lux}"
    )
    return {
        "message": "Data telemetri berhasil diterima",
        "timestamp_wib": now_wib,
    }


@app.get("/api/telemetry/latest")
def get_latest_telemetry():
    return {
        "status": "active" if is_esp32_online() else "standby",
        "esp32_online": is_esp32_online(),
        "timestamp_wib": latest_data["timestamp_wib"],
        "telemetry": latest_data["telemetry"],
    }


@app.post("/api/ask")
async def ask_soil_assistant(payload: AskPayload):
    # Prioritas 1: Data asli ESP32-S3 jika sedang online & tidak dikunci ke simulasi
    if is_esp32_online() and not payload.is_simulation:
        active_telemetry = latest_data["telemetry"]
        data_source = "esp32_live"
        data_label = f"Data sensor ASLI real-time ESP32-S3 ({latest_data['timestamp_wib']} WIB)"
    elif payload.telemetry is not None:
        active_telemetry = payload.telemetry.model_dump()
        data_source = "simulation"
        data_label = "Data sensor simulasi aktif di dashboard"
    else:
        active_telemetry = None
        data_source = "none"
        data_label = "Belum ada data sensor"

    if active_telemetry:
        sensor_context = (
            f"{data_label} — "
            f"Kelembapan tanah: {active_telemetry['soil_moisture']}%, "
            f"Suhu udara: {active_telemetry['temperature']}°C, "
            f"Kelembapan udara (RH): {active_telemetry['humidity']}%, "
            f"Tekanan barometrik: {active_telemetry['pressure']} hPa, "
            f"Intensitas cahaya: {active_telemetry['light_lux']} lux."
        )
    else:
        sensor_context = "Belum ada data sensor yang tersedia."

    system_prompt = (
        "Kamu adalah Smart Soil AI, asisten agronomi wanita muda yang cerdas, ceria, ekspresif, "
        "namun tetap profesional dan berbasis data. "
        "ATURAN WAJIB: "
        "1. Jangan pernah memakai emoji, emotikon, bullet point, tanda bintang, atau daftar bernomor. "
        "2. Berikan jawaban yang berbobot dan analitis dalam 4 sampai 5 kalimat lisan yang mengalir alami. "
        "3. Selalu sebutkan dan kaitkan angka sensor yang relevan (kelembapan tanah, suhu udara, kelembapan relatif RH, "
        "tekanan barometrik hPa, dan cahaya lux) untuk menjelaskan dampak agronominya seperti laju evaporasi, transpirasi daun, "
        "potensi jamur, atau efektivitas fotosintesis. "
        "4. Akhiri dengan rekomendasi tindakan yang konkret dan terukur, misalnya ambang persentase penyiraman atau jadwal pengecekan berikutnya."
    )
    user_prompt = f"{sensor_context}\n\nPertanyaan pengguna: {payload.question}"

    t0 = time.time()
    try:
        ai_text, model_used = await asyncio.to_thread(
            generate_ai_reply_sync, system_prompt, user_prompt
        )
        print(f"[AI OK] {model_used} ({time.time() - t0:.2f}s)")

        # Mulai generate audio di latar belakang sebelum frontend memanggil /api/tts
        asyncio.create_task(_prewarm_tts_safe(ai_text))

        return {
            "question": payload.question,
            "model_used": model_used,
            "data_source": data_source,
            "sensor_snapshot": active_telemetry,
            "ai_response": ai_text,
            "timestamp_wib": datetime.now(WIB).strftime("%Y-%m-%d %H:%M:%S"),
        }
    except HTTPException:
        raise
    except Exception as e:
        print(f"[ERROR GEMINI] {e}")
        raise HTTPException(
            status_code=502,
            detail=f"Gagal memanggil Gemini API: {str(e)}",
        )


@app.post("/api/tts")
async def synthesize_neural_speech(payload: TTSPayload):
    try:
        audio_bytes = await get_or_create_tts_bytes(payload.text)
        return Response(
            content=audio_bytes,
            media_type="audio/mpeg",
            headers={"Content-Length": str(len(audio_bytes))},
        )
    except HTTPException:
        raise
    except Exception as e:
        print(f"[ERROR TTS] {e}")
        raise HTTPException(status_code=502, detail=f"Gagal membuat suara Gadis: {str(e)}")