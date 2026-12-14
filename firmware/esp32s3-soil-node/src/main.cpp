#include <Arduino.h>
#include <Wire.h>
#include <WiFi.h>
#include <HTTPClient.h>
#include <time.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>

#define SCREEN_WIDTH 128
#define SCREEN_HEIGHT 64
#define OLED_RESET -1
#define I2C_SDA 8
#define I2C_SCL 9

// 1. WAJIB DIISI: Kredensial WiFi Hotspot
const char* WIFI_SSID = "*_*";
const char* WIFI_PASSWORD = "mozzadmeow802017";

// 2. WAJIB DIISI: IPv4 Address laptop dari hasil ipconfig
const char* SERVER_IP = "10.164.189.136";
const int SERVER_PORT = 8000;

// 3. Daftar nama Early Backers
const char* EARLY_BACKERS[] = {
  "@Daffa Naufal Hanifan",
  "@Fajri Botol"
};
const int BACKER_COUNT = sizeof(EARLY_BACKERS) / sizeof(EARLY_BACKERS[0]);

const char* NTP_SERVER = "pool.ntp.org";
const long GMT_OFFSET_SEC = 7 * 3600;
const int DAYLIGHT_OFFSET_SEC = 0;

Adafruit_SSD1306 display(SCREEN_WIDTH, SCREEN_HEIGHT, &Wire, OLED_RESET);

unsigned long lastSendTime = 0;
unsigned long lastReconnectAttempt = 0;
const unsigned long SEND_INTERVAL = 5000;

float simSoil = 64.5;
float simTemp = 28.2;
float simHum = 71.0;
float simPress = 1009.2;
float simLux = 450.0;
int lastHttpCode = 0;

void showBootScreen() {
  display.clearDisplay();
  display.setTextSize(1);
  display.setTextColor(SSD1306_WHITE);

  display.setCursor(10, 2);
  display.println("SMART SOIL AI v1.2");
  display.drawLine(0, 12, 127, 12, SSD1306_WHITE);

  display.setCursor(0, 16);
  display.println("Supported by Backers:");

  for (int i = 0; i < BACKER_COUNT && i < 4; i++) {
    display.setCursor(4, 27 + (i * 9));
    display.print("- ");
    display.println(EARLY_BACKERS[i]);
  }

  display.display();
  delay(2500);
}

void connectWiFi() {
  display.clearDisplay();
  display.setCursor(0, 0);
  display.println("Menghubungkan WiFi...");
  display.setCursor(0, 14);
  display.println(WIFI_SSID);
  display.display();

  WiFi.mode(WIFI_STA);
  WiFi.setAutoReconnect(true);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);

  int attempts = 0;
  while (WiFi.status() != WL_CONNECTED && attempts < 24) {
    delay(500);
    display.print(".");
    display.display();
    attempts++;
  }

  if (WiFi.status() == WL_CONNECTED) {
    configTime(GMT_OFFSET_SEC, DAYLIGHT_OFFSET_SEC, NTP_SERVER);
  }
}

void sendTelemetry() {
  if (WiFi.status() != WL_CONNECTED) {
    lastHttpCode = -99; // Penanda khusus WiFi terputus
    return;
  }

  simSoil = 62.0 + (random(0, 60) / 10.0);
  simTemp = 27.5 + (random(0, 20) / 10.0);
  simHum  = 68.0 + (random(0, 60) / 10.0);
  simLux  = 420.0 + random(0, 80);

  HTTPClient http;
  String url = String("http://") + SERVER_IP + ":" + String(SERVER_PORT) + "/api/telemetry";
  http.setTimeout(3000);
  http.begin(url);
  http.addHeader("Content-Type", "application/json");

  char jsonPayload[220];
  snprintf(
    jsonPayload,
    sizeof(jsonPayload),
    "{\"device_id\":\"esp32s3-soil-node\",\"soil_moisture\":%.1f,\"temperature\":%.1f,\"humidity\":%.1f,\"pressure\":%.1f,\"light_lux\":%.1f}",
    simSoil, simTemp, simHum, simPress, simLux
  );

  lastHttpCode = http.POST(jsonPayload);
  http.end();
}

void setup() {
  Serial.begin(115200);
  Wire.begin(I2C_SDA, I2C_SCL);

  if (!display.begin(SSD1306_SWITCHCAPVCC, 0x3C)) {
    while (true) {
      delay(1000);
    }
  }

  showBootScreen();
  connectWiFi();
}

void loop() {
  // Coba sambung ulang otomatis setiap 10 detik jika WiFi terputus
  if (WiFi.status() != WL_CONNECTED && millis() - lastReconnectAttempt >= 10000) {
    lastReconnectAttempt = millis();
    WiFi.disconnect();
    WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  }

  if (millis() - lastSendTime >= SEND_INTERVAL) {
    lastSendTime = millis();
    sendTelemetry();
  }

  display.clearDisplay();
  display.setTextSize(1);
  display.setTextColor(SSD1306_WHITE);

  // Baris 1: Header & Status WiFi
  display.setCursor(0, 0);
  display.print("SOIL AI");
  display.setCursor(74, 0);
  if (WiFi.status() == WL_CONNECTED) {
    display.print("[WiFi OK]");
  } else {
    display.print("[OFFLINE]");
  }
  display.drawLine(0, 10, 127, 10, SSD1306_WHITE);

  // Baris 2: Jam WIB
  struct tm timeinfo;
  display.setCursor(0, 14);
  if (getLocalTime(&timeinfo, 100)) {
    display.printf("WIB : %02d:%02d:%02d", timeinfo.tm_hour, timeinfo.tm_min, timeinfo.tm_sec);
  } else {
    display.print("WIB : Sinkronisasi...");
  }

  // Baris 3: Simulasi Sensor
  display.setCursor(0, 26);
  display.printf("Soil: %.1f%% | %.1fC", simSoil, simTemp);

  // Baris 4: Status Koneksi API
  display.setCursor(0, 38);
  if (lastHttpCode == 200) {
    display.print("API : [200 OK]");
  } else if (lastHttpCode == -99) {
    display.print("API : [NO WIFI]");
  } else if (lastHttpCode == 0) {
    display.print("API : [Menunggu...]");
  } else {
    display.printf("API : [ERR %d]", lastHttpCode);
  }

  // Baris 5: IP ESP32
  display.setCursor(0, 51);
  if (WiFi.status() == WL_CONNECTED) {
    display.print("IP  : ");
    display.println(WiFi.localIP());
  } else {
    display.print("IP  : Tidak terhubung");
  }

  display.display();
  delay(250);
}