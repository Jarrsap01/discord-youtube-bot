# 🤖 Discord YouTube Notifikasi Bot

Bot Discord yang otomatis mengirim notifikasi setiap kamu upload video baru di YouTube.

---

## 📦 Isi File

```
discord-youtube-bot/
├── bot.js               # File utama bot
├── deploy-commands.js   # Daftarkan slash command
├── config.json          # Konfigurasi (API keys dll)
├── last_video.json      # Dibuat otomatis saat bot jalan
└── package.json         # Dependencies
```

---

## 🚀 Cara Setup (Ikuti Urutan Ini!)

### LANGKAH 1 — Buat Discord Bot

1. Buka https://discord.com/developers/applications
2. Klik **"New Application"** → beri nama bot kamu
3. Pergi ke menu **"Bot"** di sidebar kiri
4. Klik **"Reset Token"** → copy tokennya → simpan sebagai `DISCORD_BOT_TOKEN`
5. Di bagian **Privileged Gateway Intents**, aktifkan:
   - ✅ Server Members Intent
   - ✅ Message Content Intent
6. Pergi ke menu **"OAuth2" → "URL Generator"**
   - Centang scope: `bot`, `applications.commands`
   - Centang permission: `Send Messages`, `Embed Links`, `Mention Everyone`
   - Copy URL yang dihasilkan → buka di browser → undang bot ke servermu

> **Catat juga Client ID** (ada di halaman General Information) untuk `deploy-commands.js`

---

### LANGKAH 2 — Dapatkan YouTube API Key

1. Buka https://console.cloud.google.com
2. Buat project baru (atau pakai yang sudah ada)
3. Cari **"YouTube Data API v3"** → klik Enable
4. Pergi ke **"Credentials"** → **"Create Credentials"** → **"API Key"**
5. Copy API key → simpan sebagai `YOUTUBE_API_KEY`

---

### LANGKAH 3 — Dapatkan YouTube Channel ID

**Cara 1 (paling mudah):**
- Buka channel YouTube kamu
- Lihat di URL: `https://www.youtube.com/channel/UCxxxxxxxxxxxxxxx`
- Bagian `UCxxxxxxxxxxxxxxx` adalah Channel ID kamu

**Cara 2 (jika URL-nya pakai nama):**
- Buka channel → klik kanan halaman → "View Page Source"
- Cari `"channelId"` di source code

---

### LANGKAH 4 — Dapatkan Discord Channel ID

1. Di Discord, buka **Settings → Advanced → aktifkan Developer Mode**
2. Klik kanan pada channel tujuan → **"Copy Channel ID"**
3. Simpan sebagai `DISCORD_CHANNEL_ID`

---

### LANGKAH 5 — Isi config.json

Edit file `config.json`:

```json
{
  "DISCORD_BOT_TOKEN": "MTxxxxxx.Gxxxxx.xxxxx",
  "DISCORD_CHANNEL_ID": "1234567890123456789",
  "YOUTUBE_API_KEY": "AIzaSyxxxxxxxxxxxxxxxxxxxxxx",
  "YOUTUBE_CHANNEL_ID": "UCxxxxxxxxxxxxxxxxxxxxxxx",
  "NOTIFY_ROLE_ID": "",
  "CHECK_INTERVAL_MINUTES": 10
}
```

> **NOTIFY_ROLE_ID** → Isi ID role Discord jika ingin bot mention role saat ada video baru (opsional, boleh dikosongkan)
> **CHECK_INTERVAL_MINUTES** → Seberapa sering bot cek YouTube (default: 10 menit)

---

### LANGKAH 6 — Install & Jalankan

```bash
# Install dependencies
npm install

# (Opsional) Daftarkan slash command /cek
# Tambahkan CLIENT_ID di config.json dulu, lalu:
node deploy-commands.js

# Jalankan bot
npm start
```

---

## ✅ Fitur Bot

| Fitur | Keterangan |
|-------|-----------|
| 🔔 Notifikasi otomatis | Cek video baru setiap X menit |
| 🎨 Embed cantik | Thumbnail, judul, deskripsi, link |
| 📣 Mention role | Bisa mention role agar member dapat notif |
| `/cek` command | Tampilkan video YouTube terbaru on-demand |
| 💾 State persisten | Tidak kirim ulang notif yang sama |

---

## ❓ FAQ

**Q: Bot tidak kirim notifikasi saat pertama jalan?**
A: Normal! Run pertama hanya menyimpan video terakhir sebagai referensi. Notifikasi baru dikirim saat ada video yang lebih baru.

**Q: Berapa menit yang direkomendasikan untuk interval?**
A: 10 menit sudah cukup. Jangan terlalu kecil (misal 1 menit) karena YouTube API punya kuota harian.

**Q: Bagaimana cara menjalankan 24/7?**
A: Gunakan layanan seperti:
- **Railway** (gratis, mudah): https://railway.app
- **Render**: https://render.com
- **VPS** (DigitalOcean, Vultr, dll)
- **PM2** di server: `pm2 start bot.js --name youtube-bot`
