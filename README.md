# 🌱 Smart Soil AI Assistant

Sistem pemantauan kondisi tanah dan lingkungan mikro berbasis **ESP32-S3 N16R8** yang terintegrasi dengan **Voice AI Assistant** dan **Web Dashboard** untuk membantu perawatan tanaman secara cerdas dan interaktif.

## 🏗️ Arsitektur Sistem

- **`firmware/`** — Kode *embedded* berbasis PlatformIO (Arduino Framework) pada **ESP32-S3 N16R8** (16MB Flash, 8MB OPI PSRAM) untuk akuisisi sensor, tampilan antarmuka OLED 0.96", dan komunikasi WiFi.
- **`backend/`** *(Segera hadir)* — REST API berbasis **Python FastAPI** yang menghubungkan telemetri sensor dan input suara dengan model AI untuk analisis kondisi tanah serta rekomendasi perawatan.
- **`web/`** *(Segera hadir)* — Antarmuka pemantauan *real-time* bagi pengguna dan *Early Backers*.

## 🔌 Konfigurasi Hardware (Node ESP32-S3)

| Komponen | Antarmuka | Pin ESP32-S3 N16R8 | Status |
| :--- | :--- | :--- | :--- |
| **OLED Display 0.96" (SSD1306)** | I2C (`0x3C`) | `SDA: GPIO 8`, `SCL: GPIO 9` | ✅ Aktif |
| **Soil Moisture Sensor** | Analog (ADC) | Segera dipasang | ⏳ Menunggu komponen |
| **AHT20 + BMP280 (Suhu & Kelembapan)** | I2C | `SDA: GPIO 8`, `SCL: GPIO 9` | ⏳ Menunggu komponen |
| **BH1750 (Intensitas Cahaya)** | I2C | `SDA: GPIO 8`, `SCL: GPIO 9` | ⏳ Menunggu komponen |
| **I2S Microphone & Audio Amp** | I2S | Segera dipasang | ⏳ Menunggu komponen |

## 🚀 Roadmap Pengembangan

- [x] **Tahap 1:** Inisialisasi firmware ESP32-S3 N16R8 & antarmuka layar OLED 0.96"
- [x] **Tahap 2:** Konektivitas WiFi Station, sinkronisasi waktu NTP (WIB), layar *booting* Early Backers, dan inisialisasi monorepo GitHub
- [ ] **Tahap 3:** Pengembangan server Backend FastAPI + integrasi AI analisis tanah & asisten suara
- [ ] **Tahap 4:** Pengiriman telemetri simulasi (*dummy telemetry*) dari ESP32-S3 ke Backend
- [ ] **Tahap 5:** Pembangunan Web Dashboard monitoring
- [ ] **Tahap 6:** Perakitan sensor fisik lengkap dan modul audio I2S

## 🤝 Early Backers

Proyek riset dan portofolio mandiri ini didukung melalui skema *micro-crowdfunding* komunitas oleh:
- `@Daffa Naufal Hanan`
- `@Muhammad Fajri Putra Laksono`
