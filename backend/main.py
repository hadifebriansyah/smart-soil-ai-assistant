from datetime import datetime, timedelta, timezone
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

app = FastAPI(title="Smart Soil AI Assistant API", version="1.0.0")

# Izinkan koneksi dari Web Dashboard nantinya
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