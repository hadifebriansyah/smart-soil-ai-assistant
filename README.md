# 🌱 Smart Soil AI Assistant

Sistem pemantauan kondisi tanah dan lingkungan mikro berbasis **ESP32-S3 N16R8** yang terintegrasi dengan **Voice AI Assistant**, arsitektur **Dual-Display**, dan **Web Dashboard** untuk membantu perawatan tanaman secara cerdas dan interaktif.

## 🏗️ Arsitektur Sistem

- **`firmware/`** — Kode *embedded* berbasis PlatformIO (Arduino Framework) pada **ESP32-S3 N16R8** (16MB Flash, 8MB OPI PSRAM) untuk akuisisi multi-sensor, rendering *dual-display* (TFT ST7789 + OLED SSD1306), navigasi *rotary encoder*, dan *streaming* audio I2S via WiFi.
- **`backend/`** *(Segera hadir)* — Server API berbasis **Python FastAPI** yang menghubungkan data telemetri sensor dan input suara dengan model AI untuk analisis kesehatan tanah serta asisten percakapan.
- **`web/`** *(Segera hadir)* — Web dashboard pemantauan *real-time* bagi pengguna dan komunitas *Early Backers*.

## 🔌 Daftar Komponen & Konfigurasi Hardware

| Kategori | Komponen | Antarmuka | Pin ESP32-S3 N16R8 | Status |
| :--- | :--- | :--- | :--- | :--- |
| **Mikrokontroler** | ESP32-S3 N16R8 (16MB Flash / 8MB PSRAM) | Dual USB-C | Core MCU | ✅ Aktif |
| **Layar Utama (GUI)** | TFT Display 2.0" ST7789 | SPI | Dipetakan saat perakitan | ⏳ Dalam pengiriman |
| **Layar Telemetri** | OLED Display 0.96" SSD1306 | I2C (`0x3C`) | `SDA: GPIO 8`, `SCL: GPIO 9` | ✅ Aktif |
| **Sensor Tanah** | Capacitive Soil Moisture Sensor | Analog (ADC) | Dipetakan saat perakitan | ⏳ Dalam pengiriman |
| **Sensor Iklim Mikro** | AHT20 + BMP280 (Suhu, Kelembapan & Tekanan) | I2C | `SDA: GPIO 8`, `SCL: GPIO 9` | ⏳ Dalam pengiriman |
| **Sensor Cahaya** | BH1750 Ambient Light Sensor | I2C | `SDA: GPIO 8`, `SCL: GPIO 9` | ⏳ Dalam pengiriman |
| **Kontrol Fisik** | Rotary Encoder Module | Digital GPIO | Dipetakan saat perakitan | ⏳ Dalam pengiriman |
| **Audio Voice AI** | I2S Microphone + I2S Amplifier & Speaker | I2S | Dipetakan saat perakitan | ⏳ Dalam pengiriman |
| **Prototyping** | Breadboard & Jumper Wires | - | - | ✅ Aktif |

## 🚀 Roadmap Pengembangan

- [x] **Tahap 1:** Inisialisasi firmware ESP32-S3 N16R8 & antarmuka layar telemetri OLED 0.96"
- [x] **Tahap 2:** Konektivitas WiFi Station, sinkronisasi waktu NTP (WIB), layar *booting* Early Backers, dan inisialisasi monorepo GitHub
- [ ] **Tahap 3:** Pengembangan server Backend FastAPI + integrasi AI analisis tanah & asisten suara
- [ ] **Tahap 4:** Pengiriman telemetri simulasi (*dummy telemetry*) dari ESP32-S3 ke Backend
- [ ] **Tahap 5:** Pembangunan Web Dashboard monitoring
- [ ] **Tahap 6:** Perakitan fisik penuh (TFT 2.0" ST7789, sensor tanah & lingkungan, rotary encoder, dan modul audio I2S)

## 🤝 Early Backers

Proyek riset dan portofolio mandiri ini didukung melalui skema *micro-crowdfunding* komunitas oleh:
- `@Daffa Naufal Hanifan`
- `@Fajri Botol`
