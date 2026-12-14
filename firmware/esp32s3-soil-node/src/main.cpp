#include <Arduino.h>
#include <Wire.h>
#include <WiFi.h>
#include <time.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>

#define SCREEN_WIDTH 128
#define SCREEN_HEIGHT 64
#define OLED_RESET -1
#define I2C_SDA 8
#define I2C_SCL 9

// Kredensial WiFi Hotspot
const char* WIFI_SSID = "*_*";
const char* WIFI_PASSWORD = "mozzadmeow802017";

// Daftar nama Early Backers (patungan Rp10.000) untuk layar booting
const char* EARLY_BACKERS[] = {
  "@Daffa Naufal Hanan",
  "@Muhammad Fajri Putra Laksono"
};
const int BACKER_COUNT = sizeof(EARLY_BACKERS) / sizeof(EARLY_BACKERS[0]);

// Konfigurasi NTP Waktu Indonesia Barat (UTC+7)
const char* NTP_SERVER = "pool.ntp.org";
const long GMT_OFFSET_SEC = 7 * 3600;
const int DAYLIGHT_OFFSET_SEC = 0;

Adafruit_SSD1306 display(SCREEN_WIDTH, SCREEN_HEIGHT, &Wire, OLED_RESET);

void showBootScreen() {
  display.clearDisplay();
  display.setTextSize(1);
  display.setTextColor(SSD1306_WHITE);

  display.setCursor(10, 2);
  display.println("SMART SOIL AI v1.1");
  display.drawLine(0, 12, 127, 12, SSD1306_WHITE);

  display.setCursor(0, 16);
  display.println("Supported by Backers:");

  for (int i = 0; i < BACKER_COUNT && i < 4; i++) {
    display.setCursor(4, 27 + (i * 9));
    display.print("- ");
    display.println(EARLY_BACKERS[i]);
  }

  display.display();
  delay(3500);
}

void connectWiFi() {
  display.clearDisplay();
  display.setCursor(0, 0);
  display.println("Menghubungkan WiFi...");
  display.setCursor(0, 14);
  display.println(WIFI_SSID);
  display.display();

  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);

  int attempts = 0;
  while (WiFi.status() != WL_CONNECTED && attempts < 20) {
    delay(500);
    display.print(".");
    display.display();
    attempts++;
  }

  if (WiFi.status() == WL_CONNECTED) {
    configTime(GMT_OFFSET_SEC, DAYLIGHT_OFFSET_SEC, NTP_SERVER);
  }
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

  // Baris 2: Jam Real-Time WIB dari NTP
  struct tm timeinfo;
  display.setCursor(0, 15);
  if (getLocalTime(&timeinfo, 100)) {
    display.printf("WIB : %02d:%02d:%02d", timeinfo.tm_hour, timeinfo.tm_min, timeinfo.tm_sec);
  } else {
    display.print("WIB : Sinkronisasi...");
  }

  // Baris 3: Alamat IP Lokal
  display.setCursor(0, 27);
  if (WiFi.status() == WL_CONNECTED) {
    display.print("IP  : ");
    display.println(WiFi.localIP());
  } else {
    display.println("IP  : Tidak terhubung");
  }

  // Baris 4: PSRAM & Status I2C
  display.setCursor(0, 39);
  display.printf("RAM : %.1f MB PSRAM", ESP.getPsramSize() / (1024.0 * 1024.0));

  display.setCursor(0, 52);
  display.print("I2C : OLED Ready");

  display.display();
  delay(500);
}