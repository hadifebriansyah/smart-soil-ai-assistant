<div align="center">

# 🌱 Smart Soil Monitor & Voice AI Assistant 🎙️

**Sistem Pemantauan Media Tanam Berbasis IoT (ESP32-S3) dengan Dashboard Web Real-Time & Asisten Suara Agronomi AI**

<p align="center">
  <img src="https://img.shields.io/badge/Version-1.0.0-10b981?style=for-the-badge&logo=semanticrelease&logoColor=white" alt="Version" />
  <img src="https://img.shields.io/badge/MCU-ESP32--S3%20N16R8-0f172a?style=for-the-badge&logo=espressif&logoColor=white" alt="ESP32-S3" />
  <img src="https://img.shields.io/badge/Backend-FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white" alt="FastAPI" />
  <img src="https://img.shields.io/badge/Frontend-React%20%2B%20Vite%20%2B%20Tailwind-38bdf8?style=for-the-badge&logo=react&logoColor=white" alt="React" />
  <img src="https://img.shields.io/badge/AI-Google%20Gemini-4285F4?style=for-the-badge&logo=google&logoColor=white" alt="Gemini AI" />
  <img src="https://img.shields.io/badge/Voice-Edge%20Neural%20TTS-8b5cf6?style=for-the-badge&logo=soundcloud&logoColor=white" alt="Neural TTS" />
</p>

<p align="center">
  <a href="#-fitur-utama-v10">✨ Fitur</a> •
  <a href="#%EF%B8%8F-arsitektur-sistem--hardware">🛰️ Arsitektur</a> •
  <a href="#-panduan-instalasi">⚙️ Instalasi</a> •
  <a href="#-cara-mengaktifkan--mengoperasikan">🚀 Cara Pakai</a> •
  <a href="#-api-endpoints">📡 API</a> •
  <a href="#%EF%B8%8F-roadmap">🗺️ Roadmap</a>
</p>

</div>

---

## 🌿 Ringkasan Proyek

**Smart Soil Monitor & Voice AI Assistant** adalah sistem *smart agriculture* *end-to-end* yang menggabungkan mikrokontroler **ESP32-S3 N16R8**, server API **FastAPI**, kecerdasan buatan **Google Gemini**, sintesis suara **Neural TTS Bahasa Indonesia**, dan antarmuka web modern bergaya ***Dark Botanical Glassmorphism***.

Cukup lewat satu dashboard, pengguna dapat memantau kesehatan tanah dan iklim mikro tanaman secara *real-time*, sekaligus berdialog langsung lewat teks maupun suara untuk mendapatkan analisis agronomi yang berbobot dan berbasis data sensor aktual.

> [!TIP]
> **Tanpa ESP32 pun tetap bisa dicoba!** Dashboard dilengkapi **Mode Simulasi** otomatis yang tetap terhubung ke **Gemini AI** dan **Suara Neural Gadis**, sehingga ideal untuk demonstrasi portofolio kapan saja.

---

## ✨ Fitur Utama (v1.0)

* 📊 **Telemetri 5 Parameter Real-Time** — Memantau kelembapan media tanam (*Capacitive Soil*), suhu udara, kelembapan relatif (RH), tekanan barometrik, dan intensitas cahaya (*lux*) lengkap dengan *radial gauge* dan grafik tren interaktif.
* 🔄 **Auto-Sync Hardware & Mode Simulasi** — Backend otomatis mendeteksi status *live* ESP32-S3 (*heartbeat timeout* 30 detik). Jika perangkat dicabut atau *standby*, sistem otomatis beralih mulus ke data simulasi tanpa error.
* 🧠 **Analisis Agronomi Berbobot (Gemini AI)** — Tidak sekadar memberi jawaban singkat, AI mengaitkan seluruh angka sensor (evaporasi, transpirasi daun, risiko kelembapan berlebih, dan pencahayaan) menjadi saran perawatan yang konkret.
* 🎙️ **Asisten Suara Natural Bahasa Indonesia (STT + Neural TTS)**
  * **Input Suara:** Tanya langsung lewat mikrofon browser menggunakan *Web Speech API* (`id-ID`).
  * **Output Suara Studio:** Menggunakan suara wanita neural **`id-ID-GadisNeural`** yang ekspresif, ramah, bebas pembacaan emoji/simbol teknis, dilengkapi *pre-warming* dan *audio cache* agar putar instan tanpa jeda kaku serta anti-*double audio*.
* 🎨 **Dark Botanical Glassmorphism UI** — Tata letak *Bento Grid* responsif dengan panel arsitektur perangkat keras dan pengaturan URL endpoint backend langsung dari tampilan web.

---

## 🛰️ Arsitektur Sistem & Hardware

### Alur Data Sistem

```mermaid
flowchart LR
    A[🌱 ESP32-S3 N16R8\n5 Sensor Lingkungan] -->|HTTP POST JSON| B[⚡ FastAPI Backend\nTelemetry & Heartbeat]
    B <--> C[🧠 Google Gemini AI\nAnalisis Agronomi]
    B <--> D[🔊 Edge Neural TTS\nid-ID-GadisNeural MP3]
    B <-->|REST API + Audio| E[💻 Web Dashboard\nReact + Vite + Tailwind]
    E -->|🎤 Web Speech STT| B
```

### 📂 Struktur Monorepo

```text
smart-soil-ai-assistant/
├── ⚡ backend/                     # Server FastAPI, integrasi Gemini AI & Edge Neural TTS
│   ├── main.py                     # Endpoint telemetri, AI agronomi, pre-warm & audio cache
│   ├── requirements.txt            # Daftar pustaka Python
│   └── .env                        # 🔒 (Lokal/Gitignored) Menyimpan GEMINI_API_KEY
├── 🔌 firmware/
│   └── esp32s3-soil-node/          # Firmware mikrokontroler ESP32-S3 N16R8
├── 💻 web/                         # Frontend Dashboard React + Vite + Tailwind CSS
│   ├── index.html
│   └── src/
│       ├── App.jsx                 # UI Bento Dashboard, grafik SVG & pemutar suara AI
│       └── index.css               # Tema Dark Botanical Glassmorphism
└── 📄 README.md
```

### 🧩 Daftar Komponen Hardware

| Komponen | Fungsi dalam Sistem | Status |
| :--- | :--- | :---: |
| **ESP32-S3 N16R8** | Mikrokontroler utama (Dual-Core, Wi-Fi, 8MB PSRAM) | 🟢 Aktif |
| **Capacitive Soil v1.2** | Probe pembaca kelembapan media tanam (ADC) | 🟢 Aktif |
| **AHT20 + BMP280** | Sensor suhu udara, kelembapan relatif (RH) & tekanan udara (I2C) | 🟢 Aktif |
| **BH1750** | Sensor intensitas cahaya lingkungan dalam satuan *lux* (I2C) | 🟢 Aktif |
| **OLED 0.96" SSD1306** | Layar HUD telemetri langsung pada perangkat | 🟡 Bertahap |
| **TFT 2.0" ST7789** | Layar antarmuka grafis utama (SPI) | ⏳ Menunggu Komponen |
| **Modul Audio I2S** | Keluaran suara langsung pada perangkat keras | ⏳ Menunggu Komponen |

---

## ⚙️ Panduan Instalasi

### 📋 Prasyarat
* **Python 3.10+** & **Node.js 18+ (LTS)**
* **Git**
* **Google Gemini API Key** — buat gratis di [Google AI Studio](https://aistudio.google.com/)
* **Browser Chrome / Edge** *(disarankan untuk fitur input suara mikrofon)*

### 1️⃣ Clone Repositori

```powershell
git clone [https://github.com/aldyanf/smart-soil-ai-assistant.git](https://github.com/aldyanf/smart-soil-ai-assistant.git)
cd smart-soil-ai-assistant
```

### 2️⃣ Instalasi Backend (FastAPI + Gemini + Neural TTS)

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

Buat file **`.env`** di dalam folder **`backend/`**, lalu isi dengan kunci API Gemini Anda:

```env
GEMINI_API_KEY=masukkan_api_key_gemini_anda_di_sini
```

> [!CAUTION]
> Jangan pernah membagikan atau mengunggah file `backend/.env` ke repositori publik. File ini sudah otomatis dilindungi oleh `.gitignore`.

### 3️⃣ Instalasi Frontend Web Dashboard

Buka tab terminal baru di folder induk proyek, lalu jalankan:

```powershell
cd web
npm install
```

### 4️⃣ Firmware ESP32-S3 *(Opsional — untuk mode perangkat fisik)*

1. Buka folder **`firmware/esp32s3-soil-node`** menggunakan PlatformIO atau Arduino IDE.
2. Sesuaikan **SSID Wi-Fi**, **Password Wi-Fi**, dan **IP Lokal Komputer** (contoh: `http://192.168.1.10:8000/api/telemetry`).
3. Unggah (*upload*) firmware ke board **ESP32-S3 N16R8**.

---

## 🚀 Cara Mengaktifkan & Mengoperasikan

Setiap kali ingin menjalankan proyek secara lokal, cukup buka **2 tab terminal** bersamaan:

### 🖥️ Terminal 1 — Menyalakan Server Backend & Mesin Suara AI

```powershell
cd backend
.\.venv\Scripts\Activate.ps1
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

* ✅ Cek status backend di `http://127.0.0.1:8000/` *(pastikan `"ai_ready": true` & `"neural_tts_ready": true`)*.
* 📖 Dokumentasi Swagger API interaktif tersedia di `http://127.0.0.1:8000/docs`.

### 🌐 Terminal 2 — Menyalakan Web Dashboard

```powershell
cd web
npm run dev
```

* ✅ Buka dashboard di browser melalui **`http://localhost:5173/`**.

### 🎮 Panduan Singkat Penggunaan

1. **🔀 Pilih Sumber Sensor:**
   * **`Sensor: Auto`** — Otomatis membaca data *real-time* ESP32-S3 saat perangkat menyala dan terhubung ke Wi-Fi yang sama.
   * **`Sensor: Simulasi`** — Mengaktifkan aliran data simulasi dinamis untuk pengujian atau demo tanpa perangkat keras.
2. **💬 Tanya ke Gemini Voice AI:**
   * Klik **pertanyaan cepat**, ketik pertanyaan manual, atau tekan ikon **🎤 Mikrofon** untuk bertanya dengan suara Bahasa Indonesia.
   * AI akan menampilkan analisis berbasis angka sensor aktif (berlabel `Live ESP32` atau `Simulasi`) dan langsung membacakannya dengan suara **Gadis**.
3. **🔊 Kontrol Audio:**
   * Klik ikon **Speaker** di pojok kanan panel AI untuk *mute/unmute* pemutaran otomatis.
   * Klik **▶ Dengar / ⏹ Stop** di bawah tiap balasan AI untuk memutar ulang atau menghentikan suara.
4. **⚙️ Pengaturan Endpoint:**
   * Klik ikon **Pengaturan** di bilah atas jika ingin mengarahkan dashboard ke alamat IP backend lain.

---

## 📡 API Endpoints

| Method | Endpoint | Deskripsi |
| :---: | :--- | :--- |
| `GET` | `/` | Status server, kesiapan Gemini AI, Neural TTS, dan status online ESP32-S3 |
| `POST` | `/api/telemetry` | Menerima paket data JSON sensor dari node ESP32-S3 |
| `GET` | `/api/telemetry/latest` | Mengambil data telemetri terakhir beserta status *online/standby* perangkat |
| `POST` | `/api/ask` | Analisis agronomi Gemini AI berdasarkan konteks sensor + *pre-warm* audio |
| `POST` | `/api/tts` | Sintesis teks ke audio MP3 menggunakan suara neural **`id-ID-GadisNeural`** |

---

## 🗺️ Roadmap Pengembangan

* [x] **v1.0** — Monorepo IoT, firmware dasar ESP32-S3, backend FastAPI + Gemini AI + Neural TTS (`Gadis`), dan Web Dashboard *Dark Botanical Glassmorphism*.
* [ ] **v1.1** — *Deployment* publik dashboard ke **Vercel (`*.vercel.app`)** & hosting API backend.
* [ ] **v1.2** — Integrasi penuh layar **TFT 2.0" ST7789** & modul **Audio I2S** pada perangkat fisik.
* [ ] **v1.3** — Penyimpanan histori telemetri ke database, profil tanaman kustom, dan notifikasi penyiraman pintar.

---

## 👨‍💻 Pengembang & Apresiasi

Dikembangkan oleh **Hadi Febriansyah**  
🎓 Mahasiswa S1 Teknik Informatika — **Universitas Negeri Malang (UM)**, Angkatan 2026

### 🤝 Early Backers
Terima kasih sebesar-besarnya atas dukungan awal pengadaan perangkat keras proyek ini:
* 💎 **`@Daffa Naufal Hanifan`** — *Hardware Seed Backer*
* 💎 **`@Fajri Botol`** — *Hardware Seed Backer*

---

<div align="center">
  <sub>Dibangun dengan ☕, 🌱, dan <b>ESP32-S3 + FastAPI + Gemini AI + React</b></sub>
</div>