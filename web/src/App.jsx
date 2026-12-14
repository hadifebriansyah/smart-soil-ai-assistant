import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Sprout,
  Droplets,
  Thermometer,
  Wind,
  Sun,
  Gauge,
  Mic,
  MicOff,
  Send,
  Volume2,
  VolumeX,
  Wifi,
  Cpu,
  Sparkles,
  RefreshCw,
  Settings2,
  HeartHandshake,
  Activity,
  CheckCircle2,
  SlidersHorizontal,
  Play,
  Square,
  Loader2,
  AlertCircle,
} from 'lucide-react';

const INITIAL_HISTORY = [
  { time: '19:40', soil: 61.2, temp: 28.6, humidity: 72.0, pressure: 1009.4, lux: 410 },
  { time: '19:45', soil: 62.4, temp: 28.4, humidity: 71.5, pressure: 1009.3, lux: 425 },
  { time: '19:50', soil: 63.1, temp: 28.3, humidity: 71.2, pressure: 1009.2, lux: 432 },
  { time: '19:55', soil: 64.5, temp: 28.1, humidity: 70.8, pressure: 1009.2, lux: 440 },
  { time: '20:00', soil: 65.0, temp: 28.0, humidity: 71.0, pressure: 1009.1, lux: 436 },
];

const QUICK_PROMPTS = [
  'Apakah tanaman perlu disiram sekarang?',
  'Analisis kondisi suhu & cahaya saat ini',
  'Rekomendasi perawatan optimal malam ini',
];

const HARDWARE_MODULES = [
  { name: 'ESP32-S3 N16R8', role: 'Dual-Core MCU • 8MB PSRAM' },
  { name: 'TFT 2.0" ST7789', role: 'SPI Main UI Display' },
  { name: 'OLED 0.96" SSD1306', role: 'I2C Live Telemetry HUD' },
  { name: 'Capacitive Soil v1.2', role: 'ADC Moisture Probe' },
  { name: 'AHT20 + BMP280', role: 'Temp, Humidity & Barometer' },
  { name: 'BH1750 + I2S Audio', role: 'Ambient Lux & Voice Out' },
];

const EARLY_BACKERS = [
  { handle: '@Daffa Naufal Hanifan', role: 'Hardware Seed Backer' },
  { handle: '@Fajri Botol', role: 'Hardware Seed Backer' },
];

function getSoilCondition(moisture) {
  if (moisture < 35) {
    return {
      label: 'Kering • Perlu Penyiraman',
      badge: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
      stroke: '#f59e0b',
    };
  }
  if (moisture <= 75) {
    return {
      label: 'Hidrasi Optimal',
      badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
      stroke: '#10b981',
    };
  }
  return {
    label: 'Terlalu Basah • Kurangi Air',
    badge: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
    stroke: '#06b6d4',
  };
}

function TelemetryAreaChart({ data, metricKey, unit, accentColor }) {
  const width = 640;
  const height = 190;
  const padX = 28;
  const padY = 24;

  const values = data.map((d) => d[metricKey]);
  const minVal = Math.min(...values);
  const maxVal = Math.max(...values);
  const span = maxVal - minVal || 1;

  const points = data.map((d, idx) => {
    const x =
      padX +
      (data.length === 1 ? (width - padX * 2) / 2 : (idx / (data.length - 1)) * (width - padX * 2));
    const normalized = (d[metricKey] - minVal) / span;
    const y = height - padY - normalized * (height - padY * 2);
    return { x, y, val: d[metricKey], time: d.time };
  });

  const linePath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');
  const areaPath = `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${height - padY} L ${points[0].x.toFixed(1)} ${height - padY} Z`;

  return (
    <div className="w-full overflow-hidden">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-48 overflow-visible">
        <defs>
          <linearGradient id={`grad-${metricKey}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={accentColor} stopOpacity="0.35" />
            <stop offset="100%" stopColor={accentColor} stopOpacity="0.0" />
          </linearGradient>
        </defs>

        {[0.25, 0.5, 0.75].map((ratio, idx) => {
          const gy = padY + ratio * (height - padY * 2);
          return (
            <line
              key={idx}
              x1={padX}
              y1={gy}
              x2={width - padX}
              y2={gy}
              stroke="rgba(148, 163, 184, 0.1)"
              strokeDasharray="4 4"
            />
          );
        })}

        <path d={areaPath} fill={`url(#grad-${metricKey})`} />
        <path
          d={linePath}
          fill="none"
          stroke={accentColor}
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {points.map((p, idx) => (
          <g key={idx}>
            <circle
              cx={p.x}
              cy={p.y}
              r={idx === points.length - 1 ? 5 : 3.2}
              fill="#060a0d"
              stroke={accentColor}
              strokeWidth="2.2"
            />
            <text
              x={p.x}
              y={height - 4}
              textAnchor="middle"
              className="fill-slate-500 text-[10px] font-mono-tech"
            >
              {p.time}
            </text>
            {(idx === points.length - 1 || idx === 0) && (
              <text
                x={p.x}
                y={p.y - 10}
                textAnchor="middle"
                className="fill-slate-200 text-[10px] font-mono-tech font-semibold"
              >
                {p.val}
                {unit}
              </text>
            )}
          </g>
        ))}
      </svg>
    </div>
  );
}

export default function App() {
  const [apiBaseUrl, setApiBaseUrl] = useState('http://127.0.0.1:8000');
  const [showApiConfig, setShowApiConfig] = useState(false);
  const [mode, setMode] = useState('auto'); // 'auto' | 'demo'
  const [backendConnected, setBackendConnected] = useState(false);
  const [hasLiveEspData, setHasLiveEspData] = useState(false);
  const [lastUpdatedWib, setLastUpdatedWib] = useState('Menunggu sinkronisasi...');

  const [telemetry, setTelemetry] = useState({
    device_id: 'esp32s3-soil-node',
    soil_moisture: 65.0,
    temperature: 28.2,
    humidity: 71.0,
    pressure: 1009.2,
    light_lux: 436.0,
  });

  const [history, setHistory] = useState(INITIAL_HISTORY);
  const [activeMetric, setActiveMetric] = useState('soil');

  // AI & Unified Gadis Neural Voice Engine (Tanpa jeda titik & anti-double)
  const [question, setQuestion] = useState('');
  const [isAsking, setIsAsking] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [ttsEnabled, setTtsEnabled] = useState(true);
  const [speakingMsgIdx, setSpeakingMsgIdx] = useState(null);
  const [loadingAudioIdx, setLoadingAudioIdx] = useState(null);
  const [voiceError, setVoiceError] = useState('');

  const playbackSessionRef = useRef(0);
  const activeAudioRef = useRef(null);
  const activeAbortRef = useRef(null);
  const activeObjectUrlRef = useRef(null);
  const chatEndRef = useRef(null);

  const [chatLog, setChatLog] = useState([
    {
      role: 'ai',
      model: 'gemini-3.1-flash-lite',
      source: 'standby',
      timestamp: 'Sistem Siap',
      text: 'Halo! Saya Smart Soil AI, asisten agronomi cerdas yang memantau media tanammu secara langsung. Saat ini kelembapan tanah berada di 65 persen dengan suhu udara 28.2°C, kelembapan relatif 71 persen, tekanan barometrik 1009.2 hPa, dan cahaya 436 lux yang tergolong stabil untuk kesehatan akar. Silakan ketik atau tekan mikrofon kalau ingin analisis perawatan lebih detail ya.',
    },
  ]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatLog]);

  const stopSpeech = useCallback(() => {
    playbackSessionRef.current += 1;

    if (activeAbortRef.current) {
      activeAbortRef.current.abort();
      activeAbortRef.current = null;
    }

    if (activeAudioRef.current) {
      const audio = activeAudioRef.current;
      audio.onplay = null;
      audio.onended = null;
      audio.onerror = null;
      audio.pause();
      activeAudioRef.current = null;
    }

    if (activeObjectUrlRef.current) {
      URL.revokeObjectURL(activeObjectUrlRef.current);
      activeObjectUrlRef.current = null;
    }

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }

    setSpeakingMsgIdx(null);
    setLoadingAudioIdx(null);
  }, []);

  useEffect(() => {
    return () => stopSpeech();
  }, [stopSpeech]);

  // Satu request MP3 utuh (sudah di-prewarm backend) -> intonasi lancar tanpa jeda panjang di titik
  const speakGadisNeural = useCallback(
    async (rawText, msgIndex = null, forcePlay = false) => {
      if (!ttsEnabled && !forcePlay) return;

      stopSpeech();
      setVoiceError('');

      const sessionId = playbackSessionRef.current;

      if (!backendConnected) {
        setVoiceError('Backend FastAPI belum tersambung — jalankan uvicorn untuk suara Gadis Neural.');
        return;
      }

      const controller = new AbortController();
      activeAbortRef.current = controller;
      setLoadingAudioIdx(msgIndex);

      try {
        const res = await fetch(`${apiBaseUrl}/api/tts`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: rawText }),
          signal: controller.signal,
        });

        if (playbackSessionRef.current !== sessionId) return;

        if (!res.ok) {
          let errMsg = `HTTP ${res.status}`;
          try {
            const j = await res.json();
            if (j.detail) errMsg = j.detail;
          } catch {
            // abaikan
          }
          throw new Error(errMsg);
        }

        const blob = await res.blob();
        if (playbackSessionRef.current !== sessionId) return;

        const blobUrl = URL.createObjectURL(blob);
        activeObjectUrlRef.current = blobUrl;

        const audio = new Audio(blobUrl);
        activeAudioRef.current = audio;

        audio.onplay = () => {
          if (playbackSessionRef.current === sessionId) {
            setLoadingAudioIdx(null);
            setSpeakingMsgIdx(msgIndex);
          }
        };

        audio.onended = () => {
          if (playbackSessionRef.current === sessionId) {
            setSpeakingMsgIdx(null);
            setLoadingAudioIdx(null);
          }
        };

        audio.onerror = () => {
          if (playbackSessionRef.current === sessionId) {
            setSpeakingMsgIdx(null);
            setLoadingAudioIdx(null);
            setVoiceError('Gagal memutar berkas audio MP3 dari server.');
          }
        };

        await audio.play();
      } catch (err) {
        if (err?.name === 'AbortError' || playbackSessionRef.current !== sessionId) return;
        setLoadingAudioIdx(null);
        setSpeakingMsgIdx(null);
        setVoiceError(`Suara Gadis gagal dimuat: ${err.message}`);
      }
    },
    [ttsEnabled, stopSpeech, backendConnected, apiBaseUrl]
  );

  // Sinkronisasi data sensor asli ESP32-S3 & simulasi setiap 4 detik
  useEffect(() => {
    let isMounted = true;

    const formatNowShort = () => new Date().toTimeString().slice(0, 5);

    const pushHistoryPoint = (point) => {
      setHistory((prev) => [...prev.slice(-9), { time: formatNowShort(), ...point }]);
    };

    const runCycle = async () => {
      let livePayload = null;
      try {
        const res = await fetch(`${apiBaseUrl}/api/telemetry/latest`, {
          signal: AbortSignal.timeout(2500),
        });
        if (res.ok) {
          const data = await res.json();
          if (isMounted) setBackendConnected(true);
          if (data.esp32_online && data.telemetry) {
            livePayload = data;
          }
        } else if (isMounted) {
          setBackendConnected(false);
        }
      } catch {
        if (isMounted) setBackendConnected(false);
      }

      if (!isMounted) return;

      if (mode === 'auto' && livePayload?.telemetry) {
        setHasLiveEspData(true);
        setTelemetry(livePayload.telemetry);
        setLastUpdatedWib(`${livePayload.timestamp_wib} WIB (Live ESP32-S3)`);
        pushHistoryPoint({
          soil: livePayload.telemetry.soil_moisture,
          temp: livePayload.telemetry.temperature,
          humidity: livePayload.telemetry.humidity,
          pressure: livePayload.telemetry.pressure,
          lux: livePayload.telemetry.light_lux,
        });
        return;
      }

      setHasLiveEspData(false);
      if (mode === 'demo') {
        setTelemetry((prev) => {
          const nextSoil = Number(
            Math.min(78, Math.max(42, prev.soil_moisture + (Math.random() - 0.48) * 1.4)).toFixed(1)
          );
          const nextTemp = Number((27.8 + Math.random() * 1.1).toFixed(1));
          const nextHum = Number((69.5 + Math.random() * 3.0).toFixed(1));
          const nextLux = Math.round(420 + Math.random() * 45);
          const updated = {
            ...prev,
            soil_moisture: nextSoil,
            temperature: nextTemp,
            humidity: nextHum,
            light_lux: nextLux,
          };
          pushHistoryPoint({
            soil: nextSoil,
            temp: nextTemp,
            humidity: nextHum,
            pressure: prev.pressure,
            lux: nextLux,
          });
          return updated;
        });
        setLastUpdatedWib(`${new Date().toTimeString().slice(0, 8)} WIB (Simulasi Aktif)`);
      } else {
        setLastUpdatedWib('ESP32-S3 Standby • Data Siaga');
      }
    };

    runCycle();
    const timer = setInterval(runCycle, 4000);
    return () => {
      isMounted = false;
      clearInterval(timer);
    };
  }, [apiBaseUrl, mode]);

  const generateDemoFallbackReply = (userQ) => {
    const { soil_moisture, temperature, humidity, pressure, light_lux } = telemetry;
    const statusTanah =
      soil_moisture < 35
        ? `cukup kering di angka ${soil_moisture}%, menandakan cadangan air perakaran mulai menipis sehingga perlu penyiraman bertahap`
        : soil_moisture <= 75
        ? `sangat ideal di angka ${soil_moisture}%, sehingga zona akar masih cukup terhidrasi tanpa risiko busuk akar`
        : `terlalu jenuh di angka ${soil_moisture}%, sehingga suplai oksigen akar bisa terhambat dan penyiraman wajib ditunda`;

    return (
      `Berdasarkan telemetri saat ini, kelembapan media tanam berada di kondisi ${statusTanah}. ` +
      `Sementara itu, suhu udara ${temperature}°C dan kelembapan relatif ${humidity}% menjaga laju transpirasi daun tetap seimbang tanpa memicu stres panas. ` +
      `Tekanan barometrik di ${pressure} hPa menandakan cuaca mikro yang cukup stabil, sedangkan cahaya ${light_lux} lux menunjukkan pencahayaan teduh yang cocok untuk fase istirahat atau pemeliharaan dalam ruangan. ` +
      `Menjawab pertanyaanmu soal "${userQ}", pantau kembali kelembapan tanah sekitar empat jam lagi dan baru lakukan penyiraman jika nilainya turun mendekati 40 persen.`
    );
  };

  const handleAskAI = async (customPrompt) => {
    const promptText = (customPrompt ?? question).trim();
    if (!promptText || isAsking) return;

    stopSpeech();
    setVoiceError('');
    setQuestion('');
    setIsAsking(true);

    const nowLabel = `${new Date().toTimeString().slice(0, 5)} WIB`;
    const nextAiIndex = chatLog.length + 1;
    setChatLog((prev) => [...prev, { role: 'user', timestamp: nowLabel, text: promptText }]);

    try {
      if (!backendConnected) {
        await new Promise((r) => setTimeout(r, 400));
        const fallbackReply = generateDemoFallbackReply(promptText);
        setChatLog((prev) => [
          ...prev,
          {
            role: 'ai',
            model: 'edge-agronomy-sim',
            source: 'simulation',
            timestamp: nowLabel,
            text: fallbackReply,
          },
        ]);
      } else {
        const res = await fetch(`${apiBaseUrl}/api/ask`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            question: promptText,
            telemetry,
            is_simulation: mode === 'demo' || !hasLiveEspData,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.detail || 'Gagal memproses permintaan AI');

        setChatLog((prev) => [
          ...prev,
          {
            role: 'ai',
            model: data.model_used || 'gemini-flash',
            source: data.data_source || 'simulation',
            timestamp: data.timestamp_wib || nowLabel,
            text: data.ai_response,
          },
        ]);
        speakGadisNeural(data.ai_response, nextAiIndex);
      }
    } catch (err) {
      const fallbackReply = generateDemoFallbackReply(promptText);
      setChatLog((prev) => [
        ...prev,
        {
          role: 'ai',
          model: 'offline-fallback',
          source: 'simulation',
          timestamp: nowLabel,
          text: `${fallbackReply} (Catatan koneksi: ${err.message})`,
        },
      ]);
    } finally {
      setIsAsking(false);
    }
  };

  const startVoiceRecognition = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert('Browser ini belum mendukung pengenalan suara Web Speech API. Gunakan Chrome atau Edge.');
      return;
    }

    stopSpeech();
    const recognition = new SpeechRecognition();
    recognition.lang = 'id-ID';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => setIsListening(true);
    recognition.onend = () => setIsListening(false);
    recognition.onerror = () => setIsListening(false);
    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setQuestion(transcript);
      handleAskAI(transcript);
    };

    recognition.start();
  };

  const soilInfo = getSoilCondition(telemetry.soil_moisture);
  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset =
    circumference - (Math.min(100, Math.max(0, telemetry.soil_moisture)) / 100) * circumference;

  const metricTabs = [
    { key: 'soil', label: 'Kelembapan Tanah', unit: '%', color: '#10b981' },
    { key: 'temp', label: 'Suhu Udara', unit: '°C', color: '#f59e0b' },
    { key: 'lux', label: 'Intensitas Cahaya', unit: ' lx', color: '#06b6d4' },
  ];
  const currentTab = metricTabs.find((m) => m.key === activeMetric) || metricTabs[0];

  return (
    <div className="min-h-screen text-slate-100 pb-12">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#060a0d]/80 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-400 to-teal-600 flex items-center justify-center shadow-lg shadow-emerald-500/20">
              <Sprout className="w-5 h-5 text-slate-950 stroke-[2.4]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-bold text-base sm:text-lg tracking-tight text-white">
                  Smart Soil AI
                </h1>
                <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-mono-tech bg-emerald-500/10 text-emerald-300 border border-emerald-500/25">
                  ESP32-S3 N16R8
                </span>
              </div>
              <p className="text-xs text-slate-400 hidden sm:block">
                Autonomous Botanical Telemetry & Voice Agronomy Assistant
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <div
              className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium border ${
                backendConnected
                  ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                  : 'bg-cyan-500/10 text-cyan-300 border-cyan-500/30'
              }`}
            >
              {backendConnected ? (
                <>
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  <Wifi className="w-3.5 h-3.5" />
                  <span className="hidden md:inline">
                    {hasLiveEspData && mode === 'auto'
                      ? 'Live ESP32-S3 + AI'
                      : 'FastAPI AI Connected (Simulasi)'}
                  </span>
                  <span className="md:hidden">AI Aktif</span>
                </>
              ) : (
                <>
                  <Activity className="w-3.5 h-3.5" />
                  <span className="hidden md:inline">Standalone Demo Mode</span>
                  <span className="md:hidden">Demo</span>
                </>
              )}
            </div>

            <button
              onClick={() => setMode((m) => (m === 'auto' ? 'demo' : 'auto'))}
              className="px-3 py-1.5 rounded-xl text-xs font-medium bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200 transition cursor-pointer"
              title="Auto = otomatis baca ESP32-S3 asli saat menyala"
            >
              {mode === 'auto' ? 'Sensor: Auto' : 'Sensor: Simulasi'}
            </button>

            <button
              onClick={() => setShowApiConfig((v) => !v)}
              className="p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 transition cursor-pointer"
              title="Konfigurasi URL Backend FastAPI"
            >
              <Settings2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {showApiConfig && (
          <div className="border-t border-white/10 bg-slate-900/90 px-4 sm:px-8 py-3">
            <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs text-slate-300">
                <SlidersHorizontal className="w-4 h-4 text-emerald-400" />
                <span>Endpoint Backend FastAPI:</span>
              </div>
              <div className="flex items-center gap-2 flex-1 max-w-md">
                <input
                  type="text"
                  value={apiBaseUrl}
                  onChange={(e) => setApiBaseUrl(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg bg-slate-950 border border-white/15 text-xs font-mono-tech text-emerald-300 focus:outline-none focus:border-emerald-400"
                  placeholder="http://127.0.0.1:8000"
                />
                <button
                  onClick={() => setShowApiConfig(false)}
                  className="px-3 py-1.5 rounded-lg bg-emerald-500 text-slate-950 font-semibold text-xs hover:bg-emerald-400 transition cursor-pointer"
                >
                  Terapkan
                </button>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Main Bento Dashboard Grid */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
        {/* Top Row: Soil Moisture Hero + 4 Microclimate Sensor Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <section className="lg:col-span-5 rounded-3xl bg-slate-900/60 backdrop-blur-xl border border-white/10 p-6 flex flex-col justify-between relative overflow-hidden">
            <div className="absolute -right-12 -top-12 w-44 h-44 rounded-full bg-emerald-500/10 blur-2xl pointer-events-none" />

            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="text-xs font-mono-tech uppercase tracking-wider text-slate-400">
                  Primary Probe • Capacitive v1.2
                </span>
                <h2 className="text-xl font-bold text-white mt-0.5">Kelembapan Media Tanam</h2>
              </div>
              <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${soilInfo.badge}`}>
                {soilInfo.label}
              </span>
            </div>

            <div className="my-6 flex items-center justify-around gap-4">
              <div className="relative w-36 h-36 flex items-center justify-center">
                <svg className="w-36 h-36 -rotate-90" viewBox="0 0 140 140">
                  <circle
                    cx="70"
                    cy="70"
                    r={radius}
                    fill="none"
                    stroke="rgba(148, 163, 184, 0.14)"
                    strokeWidth="12"
                  />
                  <circle
                    cx="70"
                    cy="70"
                    r={radius}
                    fill="none"
                    stroke={soilInfo.stroke}
                    strokeWidth="12"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeDashoffset}
                    className="transition-all duration-700 ease-out"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-3xl font-extrabold font-mono-tech text-white">
                    {telemetry.soil_moisture.toFixed(1)}
                    <span className="text-base text-slate-400">%</span>
                  </span>
                  <span className="text-[11px] text-slate-400">Volumetric</span>
                </div>
              </div>

              <div className="space-y-3 flex-1 max-w-[190px]">
                <div className="p-3 rounded-2xl bg-slate-950/60 border border-white/5">
                  <div className="text-[11px] text-slate-400">Zona Target Ideal</div>
                  <div className="text-sm font-mono-tech font-semibold text-emerald-300 mt-0.5">
                    40.0% – 75.0%
                  </div>
                </div>
                <div className="p-3 rounded-2xl bg-slate-950/60 border border-white/5">
                  <div className="text-[11px] text-slate-400">Node ID</div>
                  <div className="text-xs font-mono-tech text-slate-200 mt-0.5 truncate">
                    {telemetry.device_id}
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-white/10 flex items-center justify-between text-xs text-slate-400">
              <span>Pembaruan Terakhir</span>
              <span className="font-mono-tech text-slate-300">{lastUpdatedWib}</span>
            </div>
          </section>

          <section className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-3xl bg-slate-900/60 backdrop-blur-xl border border-white/10 p-5 flex flex-col justify-between hover:border-amber-500/30 transition">
              <div className="flex items-center justify-between">
                <div className="p-2.5 rounded-2xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
                  <Thermometer className="w-5 h-5" />
                </div>
                <span className="text-xs font-mono-tech text-slate-400">AHT20 • I2C</span>
              </div>
              <div className="my-4">
                <div className="text-sm text-slate-400">Suhu Udara Mikro</div>
                <div className="text-3xl font-bold font-mono-tech text-white mt-1">
                  {telemetry.temperature.toFixed(1)}
                  <span className="text-lg text-amber-400 ml-1">°C</span>
                </div>
              </div>
              <div className="text-xs text-slate-400 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>Rentang tropis stabil (24°C – 31°C)</span>
              </div>
            </div>

            <div className="rounded-3xl bg-slate-900/60 backdrop-blur-xl border border-white/10 p-5 flex flex-col justify-between hover:border-sky-500/30 transition">
              <div className="flex items-center justify-between">
                <div className="p-2.5 rounded-2xl bg-sky-500/10 text-sky-400 border border-sky-500/20">
                  <Droplets className="w-5 h-5" />
                </div>
                <span className="text-xs font-mono-tech text-slate-400">AHT20 • RH</span>
              </div>
              <div className="my-4">
                <div className="text-sm text-slate-400">Kelembapan Relatif</div>
                <div className="text-3xl font-bold font-mono-tech text-white mt-1">
                  {telemetry.humidity.toFixed(1)}
                  <span className="text-lg text-sky-400 ml-1">%</span>
                </div>
              </div>
              <div className="text-xs text-slate-400 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>Transpirasi daun terjaga optimal</span>
              </div>
            </div>

            <div className="rounded-3xl bg-slate-900/60 backdrop-blur-xl border border-white/10 p-5 flex flex-col justify-between hover:border-violet-500/30 transition">
              <div className="flex items-center justify-between">
                <div className="p-2.5 rounded-2xl bg-violet-500/10 text-violet-400 border border-violet-500/20">
                  <Gauge className="w-5 h-5" />
                </div>
                <span className="text-xs font-mono-tech text-slate-400">BMP280</span>
              </div>
              <div className="my-4">
                <div className="text-sm text-slate-400">Tekanan Barometrik</div>
                <div className="text-3xl font-bold font-mono-tech text-white mt-1">
                  {telemetry.pressure.toFixed(1)}
                  <span className="text-base text-violet-400 ml-1.5">hPa</span>
                </div>
              </div>
              <div className="text-xs text-slate-400 flex items-center gap-1.5">
                <Wind className="w-3.5 h-3.5 text-violet-400" />
                <span>Cuaca lokal cenderung cerah / stabil</span>
              </div>
            </div>

            <div className="rounded-3xl bg-slate-900/60 backdrop-blur-xl border border-white/10 p-5 flex flex-col justify-between hover:border-cyan-500/30 transition">
              <div className="flex items-center justify-between">
                <div className="p-2.5 rounded-2xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                  <Sun className="w-5 h-5" />
                </div>
                <span className="text-xs font-mono-tech text-slate-400">BH1750 • LUX</span>
              </div>
              <div className="my-4">
                <div className="text-sm text-slate-400">Intensitas Cahaya</div>
                <div className="text-3xl font-bold font-mono-tech text-white mt-1">
                  {Math.round(telemetry.light_lux)}
                  <span className="text-base text-cyan-400 ml-1.5">lux</span>
                </div>
              </div>
              <div className="text-xs text-slate-400 flex items-center gap-1.5">
                <Sun className="w-3.5 h-3.5 text-cyan-400" />
                <span>
                  {telemetry.light_lux > 800
                    ? 'Fase fotosintesis aktif'
                    : 'Cahaya teduh / dalam ruangan'}
                </span>
              </div>
            </div>
          </section>
        </div>

        {/* Middle & Bottom Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-6">
            <section className="rounded-3xl bg-slate-900/60 backdrop-blur-xl border border-white/10 p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
                <div>
                  <h3 className="text-lg font-bold text-white">Grafik Telemetri Real-Time</h3>
                  <p className="text-xs text-slate-400">
                    Rekaman aliran data sensor berkala dari node ESP32-S3
                  </p>
                </div>

                <div className="flex items-center gap-1.5 bg-slate-950/80 p-1 rounded-xl border border-white/10">
                  {metricTabs.map((tab) => (
                    <button
                      key={tab.key}
                      onClick={() => setActiveMetric(tab.key)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
                        activeMetric === tab.key
                          ? 'bg-emerald-500 text-slate-950 font-semibold shadow'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {tab.label.split(' ')[1] || tab.label}
                    </button>
                  ))}
                </div>
              </div>

              <TelemetryAreaChart
                data={history}
                metricKey={currentTab.key}
                unit={currentTab.unit}
                accentColor={currentTab.color}
              />
            </section>

            <section className="rounded-3xl bg-slate-900/60 backdrop-blur-xl border border-white/10 p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2.5">
                  <Cpu className="w-5 h-5 text-emerald-400" />
                  <h3 className="text-base font-bold text-white">Arsitektur Perangkat Keras</h3>
                </div>
                <span className="text-xs font-mono-tech text-slate-400">Dual-Display + I2S</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {HARDWARE_MODULES.map((mod, idx) => (
                  <div
                    key={idx}
                    className="p-3.5 rounded-2xl bg-slate-950/60 border border-white/5 flex flex-col justify-between"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-200">{mod.name}</span>
                      <span className="w-2 h-2 rounded-full bg-emerald-400" />
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1.5">{mod.role}</p>
                  </div>
                ))}
              </div>

              <div className="mt-5 pt-4 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs text-slate-300">
                  <HeartHandshake className="w-4 h-4 text-rose-400" />
                  <span className="font-semibold">Early Backers:</span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {EARLY_BACKERS.map((b, i) => (
                    <span
                      key={i}
                      className="px-3 py-1 rounded-full text-xs font-mono-tech bg-white/5 border border-white/10 text-emerald-300"
                    >
                      {b.handle}
                    </span>
                  ))}
                </div>
              </div>
            </section>
          </div>

          {/* Right 5 Columns: Gemini AI & Expressive Gadis Neural Voice */}
          <section className="lg:col-span-5 rounded-3xl bg-slate-900/60 backdrop-blur-xl border border-white/10 p-6 flex flex-col justify-between min-h-[540px]">
            <div>
              <div className="flex items-center justify-between gap-2 pb-4 border-b border-white/10">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-white">Gemini Voice AI</h3>
                    <p className="text-[11px] text-slate-400">
                      Neural Studio • Gadis Expressive (ID)
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="hidden sm:inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-medium bg-emerald-500/10 text-emerald-300 border border-emerald-500/25">
                    Suara: Gadis
                  </span>

                  <button
                    type="button"
                    onClick={() => {
                      if (ttsEnabled) stopSpeech();
                      setTtsEnabled((v) => !v);
                    }}
                    className={`p-2 rounded-xl border transition cursor-pointer ${
                      ttsEnabled
                        ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                        : 'bg-white/5 border-white/10 text-slate-400'
                    }`}
                    title={ttsEnabled ? 'Suara AI Aktif (Klik untuk bisukan)' : 'Suara AI Dibisukan'}
                  >
                    {ttsEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {voiceError && (
                <div className="mt-3 px-3 py-2 rounded-xl bg-rose-500/10 border border-rose-500/30 text-[11px] text-rose-300 flex items-center gap-2">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{voiceError}</span>
                </div>
              )}

              <div className="my-4 space-y-3 max-h-[320px] overflow-y-auto pr-1">
                {chatLog.map((msg, idx) => (
                  <div
                    key={idx}
                    className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-[92%] rounded-2xl px-4 py-3 text-xs leading-relaxed whitespace-pre-line ${
                        msg.role === 'user'
                          ? 'bg-emerald-500 text-slate-950 font-medium rounded-br-sm'
                          : 'bg-slate-950/80 border border-white/10 text-slate-200 rounded-bl-sm'
                      }`}
                    >
                      {msg.text}
                    </div>

                    <div className="flex items-center gap-2 mt-1 px-1">
                      <span className="text-[10px] font-mono-tech text-slate-500">
                        {msg.role === 'ai'
                          ? `${msg.source === 'esp32_live' ? 'Live ESP32' : 'Simulasi'} • ${msg.timestamp}`
                          : msg.timestamp}
                      </span>

                      {msg.role === 'ai' && (
                        <button
                          type="button"
                          onClick={() =>
                            speakingMsgIdx === idx || loadingAudioIdx === idx
                              ? stopSpeech()
                              : speakGadisNeural(msg.text, idx, true)
                          }
                          className="inline-flex items-center gap-1 text-[10px] font-medium text-emerald-400 hover:text-emerald-300 transition cursor-pointer"
                          title={
                            speakingMsgIdx === idx || loadingAudioIdx === idx
                              ? 'Hentikan suara'
                              : 'Putar suara Gadis'
                          }
                        >
                          {loadingAudioIdx === idx ? (
                            <>
                              <Loader2 className="w-2.5 h-2.5 animate-spin" />
                              <span>Memuat...</span>
                            </>
                          ) : speakingMsgIdx === idx ? (
                            <>
                              <Square className="w-2.5 h-2.5 fill-current" />
                              <span>Stop</span>
                            </>
                          ) : (
                            <>
                              <Play className="w-2.5 h-2.5 fill-current" />
                              <span>Dengar</span>
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  </div>
                ))}

                {isAsking && (
                  <div className="flex items-center gap-2 text-xs text-emerald-400 font-mono-tech px-2">
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Menganalisis data sensor dengan Gemini...</span>
                  </div>
                )}
                <div ref={chatEndRef} />
              </div>
            </div>

            <div className="space-y-3 pt-3 border-t border-white/10">
              <div className="flex flex-wrap gap-1.5">
                {QUICK_PROMPTS.map((qp, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleAskAI(qp)}
                    disabled={isAsking}
                    className="text-[11px] px-2.5 py-1 rounded-full bg-white/5 hover:bg-emerald-500/15 hover:text-emerald-300 border border-white/10 text-slate-300 transition cursor-pointer disabled:opacity-50"
                  >
                    {qp}
                  </button>
                ))}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleAskAI();
                }}
                className="flex items-center gap-2"
              >
                <button
                  type="button"
                  onClick={startVoiceRecognition}
                  className={`p-3 rounded-2xl border transition cursor-pointer shrink-0 ${
                    isListening
                      ? 'bg-rose-500/20 border-rose-500 text-rose-300 animate-pulse'
                      : 'bg-slate-950 border-white/10 text-slate-300 hover:border-emerald-400/50 hover:text-emerald-300'
                  }`}
                  title="Tanya lewat suara (Bahasa Indonesia)"
                >
                  {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                </button>

                <input
                  type="text"
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder={
                    isListening ? 'Mendengarkan suara Anda...' : 'Tanya kondisi tanah atau perawatan...'
                  }
                  className="w-full px-4 py-2.5 rounded-2xl bg-slate-950 border border-white/10 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-400"
                />

                <button
                  type="submit"
                  disabled={isAsking || !question.trim()}
                  className="p-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold transition cursor-pointer disabled:opacity-40 shrink-0"
                  title="Kirim pertanyaan"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>
          </section>
        </div>

        <footer className="pt-4 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>
            Smart Soil Monitor & Voice AI Assistant • S1 Teknik Informatika UM (Angkatan 2026)
          </span>
          <span className="font-mono-tech">FastAPI + Gemini AI + React + ESP32-S3</span>
        </footer>
      </main>
    </div>
  );
}