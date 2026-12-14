import os
from datetime import datetime, timedelta, timezone
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from google import genai
from google.genai import types
from pydantic import BaseModel

load_dotenv()

app = FastAPI(title="Smart Soil AI Assistant API", version="1.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

WIB = timezone(timedelta(hours=7))


class TelemetryPayload(BaseModel):
    device_id: str = "esp32s3-soil-node"
    soil_moisture: float
    temperature: float
    humidity: float
    pressure: float
    light_lux: float


class AskPayload(BaseModel):
    question: str = "Bagaimana kondisi tanah tanaman saya sekarang dan apa saran perawatannya?"


latest_data = {
    "status": "Menunggu data pertama dari ESP32-S3",
    "timestamp_wib": None,
    "telemetry": None,
}


@app.get("/")
def root():
    return {
        "service": "Smart Soil AI Assistant Backend",
        "status": "online",
        "ai_ready": bool(os.getenv("GEMINI_API_KEY")),
        "time_wib": datetime.now(WIB).strftime("%Y-%m-%d %H:%M:%S"),
    }


@app.post("/api/telemetry")
def receive_telemetry(payload: TelemetryPayload):
    now_wib = datetime.now(WIB).strftime("%Y-%m-%d %H:%M:%S")
    latest_data["status"] = "active"
    latest_data["timestamp_wib"] = now_wib
    latest_data["telemetry"] = payload.model_dump()
    print(
        f"[{now_wib} WIB] Data dari {payload.device_id} -> "
        f"Tanah: {payload.soil_moisture}% | Suhu: {payload.temperature}C"
    )
    return {
        "message": "Data telemetri berhasil diterima",
        "timestamp_wib": now_wib,
    }


@app.get("/api/telemetry/latest")
def get_latest_telemetry():
    return latest_data


def generate_ai_reply(client: genai.Client, system_prompt: str, user_prompt: str) -> tuple[str, str]:
    candidates = [
        "gemini-2.5-flash",
        "gemini-2.0-flash",
        "gemini-2.5-flash-lite",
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
                    system_instruction=system_prompt
                ),
                contents=user_prompt,
            )
            return response.text, model_name
        except Exception as e:
            last_error = e
            continue

    raise RuntimeError(f"Semua kandidat model gagal. Error terakhir: {last_error}")


@app.post("/api/ask")
def ask_soil_assistant(payload: AskPayload):
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        raise HTTPException(
            status_code=500,
            detail="GEMINI_API_KEY belum terbaca di file backend/.env",
        )

    telemetry = latest_data.get("telemetry")
    if telemetry:
        sensor_context = (
            f"Data sensor terbaru ({latest_data['timestamp_wib']} WIB): "
            f"Kelembapan tanah {telemetry['soil_moisture']}%, "
            f"Suhu udara {telemetry['temperature']}°C, "
            f"Kelembapan udara {telemetry['humidity']}%, "
            f"Tekanan udara {telemetry['pressure']} hPa, "
            f"Intensitas cahaya {telemetry['light_lux']} lux."
        )
    else:
        sensor_context = "Belum ada data sensor yang masuk dari ESP32-S3."

    system_prompt = (
        "Kamu adalah Smart Soil AI Assistant, asisten agronomi cerdas yang terhubung "
        "dengan node sensor ESP32-S3. Jawab dalam bahasa Indonesia yang ringkas, ramah, "
        "dan praktis berdasarkan data sensor terbaru."
    )
    user_prompt = f"{sensor_context}\n\nPertanyaan pengguna: {payload.question}"

    try:
        client = genai.Client(api_key=api_key)
        ai_text, model_used = generate_ai_reply(client, system_prompt, user_prompt)
        return {
            "question": payload.question,
            "model_used": model_used,
            "sensor_snapshot": telemetry,
            "ai_response": ai_text,
            "timestamp_wib": datetime.now(WIB).strftime("%Y-%m-%d %H:%M:%S"),
        }
    except Exception as e:
        print(f"[ERROR GEMINI] {e}")
        raise HTTPException(
            status_code=502,
            detail=f"Gagal memanggil Gemini API: {str(e)}",
        )