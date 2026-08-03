# 🔊 EWS Speaker Simulation

<p align="center">
  <img src="https://img.shields.io/badge/Node.js-43853D?style=for-the-badge&logo=node.js&logoColor=white" />
  <img src="https://img.shields.io/badge/RabbitMQ-FF6600?style=for-the-badge&logo=rabbitmq&logoColor=white" />
  <img src="https://img.shields.io/badge/AMQP-FF6600?style=for-the-badge" />
  <img src="https://img.shields.io/badge/PowerShell-5391FE?style=for-the-badge&logo=powershell&logoColor=white" />
</p>

> **Speaker Simulation Client** — Aplikasi Node.js yang berlangganan ke RabbitMQ topic command untuk mensimulasikan output audio alarm dari EWS Panic Button. Memutar suara hewan (bee/tiger) secara acak sebagai respons terhadap trigger darurat.

---

## 📋 Table of Contents

- [Overview](#-overview)
- [Features](#-features)
- [Prerequisites](#-prerequisites)
- [Installation](#-installation)
- [Configuration](#-configuration)
- [Usage](#-usage)
- [Architecture](#-architecture)
- [MQTT Protocol](#-mqtt-protocol)
- [Project Structure](#-project-structure)
- [Troubleshooting](#-troubleshooting)

---

## 🔭 Overview

Aplikasi ini berfungsi sebagai **simulator speaker** dalam ekosistem Early Warning System (EWS). Ketika Panic Button ditekan, aplikasi akan menerima perintah melalui RabbitMQ dan mulai memutar suara hewan secara berulang setiap 3 detik hingga tombol dilepas.

```
┌──────────────┐      MQTT      ┌──────────────────┐      Audio      ┌─────────┐
│ Panic Button │ ═════════════► │ Speaker Simulation│ ═════════════► │ Speaker │
│   (ESP32)    │   Command      │    (Node.js)      │   Output      │  (PC)   │
└──────────────┘                └──────────────────┘               └─────────┘
```

---

## ✨ Features

- 📡 **AMQP Consumer** — Berlangganan ke RabbitMQ exchange topic secara real-time
- 🔊 **Random Animal Sounds** — Memutar suara bee atau tiger secara acak
- ⏱️ **Interval Alarm** — Suara berulang setiap 3 detik selama alarm aktif
- 🆔 **GUID Filtering** — Hanya merespons command dengan GUID yang cocok
- 🔄 **Auto Reconnect** — Menangani koneksi ulang ke RabbitMQ jika terputus
- 🖥️ **PowerShell Audio** — Menggunakan Media.SoundPlayer untuk playback

---

## 📦 Prerequisites

- [Node.js](https://nodejs.org/) v16+
- [RabbitMQ](https://www.rabbitmq.com/) Server (atau akses ke broker MQTT/AMQP)
- Windows OS (karena menggunakan PowerShell untuk audio playback)
- File audio `.wav` di folder `sounds/`

---

## 🚀 Installation

### 1. Clone Repository

```bash
git clone https://github.com/theofanu99/ews-speaker-simulation.git
cd ews-speaker-simulation
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Prepare Audio Files

Pastikan folder `sounds/` berisi minimal 2 file audio:

```
sounds/
├── bee.wav
└── tiger.wav
```

> Format yang didukung: `.wav` (PowerShell SoundPlayer native support)

---

## ⚙️ Configuration

Buat file `.env` di root project dengan variabel berikut:

```env
# RabbitMQ Connection
RABBITMQ_URL=amqp://username:password@host:port/vhost

# Exchange & Routing
COMMAND_EXCHANGE=amq.topic
COMMAND_ROUTING_PREFIX=tnwk.commands.speaker

# Device Identity
SPEAKER_GUID=928c3b95-9c12-466b-a2ba-e4c294706a27
```

### Environment Variables

| Variable | Description | Example |
|----------|-------------|---------|
| `RABBITMQ_URL` | AMQP connection string | `amqp://user:pass@localhost:5672/%2F` |
| `COMMAND_EXCHANGE` | Nama exchange RabbitMQ | `amq.topic` |
| `COMMAND_ROUTING_PREFIX` | Prefix routing key | `tnwk.commands.speaker` |
| `SPEAKER_GUID` | GUID unik perangkat speaker | `928c3b95-...` |

> ⚠️ **Jangan commit file `.env` ke repository!** Pastikan `.env` sudah masuk ke `.gitignore`.

---

## 🎮 Usage

### Start the Application

```bash
node index.js
```

### Expected Output

```
Speaker client connected
Listening routing key: tnwk.commands.speaker
Speaker GUID: 928c3b95-9c12-466b-a2ba-e4c294706a27

COMMAND RECEIVED: 928c3b95-9c12-466b-a2ba-e4c294706a27#0
ALARM ON - suara hewan aktif
Memutar suara: tiger.wav

COMMAND RECEIVED: 928c3b95-9c12-466b-a2ba-e4c294706a27#1
ALARM OFF - suara hewan berhenti
```

### Payload Format

```
{SPEAKER_GUID}#{STATE}
```

| State | Action |
|-------|--------|
| `0` | **Alarm ON** — Mulai memutar suara hewan setiap 3 detik |
| `1` | **Alarm OFF** — Hentikan pemutaran suara |

---

## 🏗 Architecture

### Data Flow

```
┌─────────────────┐
│   Panic Button  │
│     (ESP32)     │
└────────┬────────┘
         │ MQTT Publish
         ▼
┌─────────────────┐     ┌─────────────────┐
│  RabbitMQ       │────►│  Speaker Client │
│  Broker         │ AMQP│  (Node.js)      │
└─────────────────┘     └────────┬────────┘
                                 │ PowerShell
                                 ▼
                          ┌──────────────┐
                          │ Windows Audio│
                          │   Output     │
                          └──────────────┘
```

### Core Functions

| Function | Description |
|----------|-------------|
| `startSpeakerClient()` | Inisialisasi koneksi AMQP dan mulai consume message |
| `startAlarm()` | Mulai interval pemutaran suara acak |
| `stopAlarm()` | Hentikan interval dan reset state |
| `playSound(filePath)` | Execute PowerShell SoundPlayer untuk memutar file WAV |
| `playRandomAnimalSound()` | Pilih file audio acak dari array `sounds` |

---

## 📡 MQTT Protocol

### Exchange Type
- **Type:** `topic`
- **Durable:** `true`

### Queue
- **Type:** Exclusive, non-durable
- **Binding:** Bound ke exchange dengan routing key `tnwk.commands.speaker`

### Message Handling
- **Acknowledgment:** Manual (`channel.ack(msg)`)
- **Filtering:** GUID validation sebelum eksekusi command
- **Error Handling:** GUID mismatch akan di-skip tanpa eksekusi

---

## 📁 Project Structure

```
ews-speaker-simulation/
├── index.js              # Entry point & main logic
├── .env                  # Environment variables (ignored by git)
├── .gitignore            # Git ignore rules
├── package.json          # Dependencies & scripts
├── package-lock.json     # Lock file
└── sounds/               # Audio assets
    ├── bee.wav
    └── tiger.wav
```

---

## 🔧 Troubleshooting

### Audio tidak keluar
- Pastikan file `.wav` ada di folder `sounds/`
- Cek volume speaker Windows
- Pastikan PowerShell tidak diblokir oleh Windows Defender

### RabbitMQ tidak terhubung
- Verifikasi `RABBITMQ_URL` di file `.env`
- Pastikan broker RabbitMQ aktif dan accessible
- Cek firewall tidak memblok port AMQP (default: 5672)

### GUID tidak cocok
- Pastikan `SPEAKER_GUID` di `.env` sama dengan GUID Panic Button
- Cek log: `GUID tidak cocok, command diabaikan`

---

## 👤 Author

**Theofanu Rinaldo**
- GitHub: [@theofanu99](https://github.com/theofanu99)
- LinkedIn: [Theofanu Rinaldo Santoso](https://www.linkedin.com/in/theofanu-rinaldo-santoso-042119423/)

---

<p align="center">
  <sub>Part of Early Warning System for wildlife conservation at Taman Nasional Way Kambas</sub>
</p>
