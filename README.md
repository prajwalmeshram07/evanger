# Evanger — Full-Stack Event Management & Local AI Lost & Found Platform

**Evanger** is a full-stack campus event management platform built with **React 19 + Vite**, **Node.js + Express 5**, **MongoDB**, **Socket.IO**, and a **100% local PyTorch + OpenCLIP AI microservice**.

It supports event creation, participant registrations, waitlists, team management, fast QR-code attendance scanning, real-time community chat & voice rooms, live bus & transport tracking, volunteer management, analytics, automated PDF certificates, and a dedicated **Lost & Found Department** with local AI visual matching and one-time QR claim verification.

---

## Tech Stack

### Frontend (`client/`)
- **React 19** + **Vite 8**
- **Tailwind CSS**
- **Redux Toolkit** & **React Router v7**
- **Axios** & **Socket.IO Client**
- **jsQR** + **ZXing (`TRY_HARDER`)** + native `BarcodeDetector` (`FastQRScanner`) for live & capture-based QR scanning
- **Leaflet / React-Leaflet** for live bus & transport tracking maps
- **Recharts** for analytics dashboards

### Backend (`server/`)
- **Node.js** + **Express 5**
- **MongoDB** with **Mongoose**
- **Socket.IO** for community chat, notifications, live transport updates, and WebRTC voice signaling
- **JWT** & **bcryptjs** for role-based authentication (`student`, `volunteer`, `organizer`, `admin`, `LOST_FOUND_ADMIN`)
- **Multer**, **PDFKit**, **QRCode**, **Nodemailer**, and **node-cron**

### Local AI Microservice (`ai-service/`)
- **FastAPI** + **Uvicorn**
- **PyTorch** + **OpenCLIP (`ViT-B-32`, `laion2b_s34b_b79k`)**
- Runs 100% locally (automatic CUDA FP16 with CPU fallback — no external AI API keys required)
- Combines **75% visual image similarity** with **25% category, color, description, and event/location context**

---

## Project Structure

```text
evanger/
├── ai-service/               # Local FastAPI + OpenCLIP ViT-B/32 image embedding & ranking service
│   ├── main.py
│   ├── requirements.txt
│   └── README.md
├── client/                   # React + Vite frontend
│   ├── src/
│   │   ├── components/       # UI components, FastQRScanner, transport & Lost & Found sections
│   │   ├── layouts/          # Dashboard layout
│   │   ├── pages/            # Role dashboards, QRScanner, Transport, Lost & Found & L&F Admin
│   │   ├── store/            # Redux store & auth slice
│   │   └── utils/            # API & Lost & Found API helpers
│   └── package.json
├── server/                   # Node.js + Express + Socket.IO backend
│   ├── config/               # MongoDB connection
│   ├── controllers/          # Auth, events, attendance, transport, Lost & Found controllers
│   ├── cron/                 # Scheduled jobs (team & claim expiry)
│   ├── middleware/           # Auth, upload & rate-limiting middleware
│   ├── models/               # Mongoose schemas
│   ├── public/               # Uploaded media & generated certificates
│   ├── routes/               # REST API routes
│   ├── socket/               # Socket.IO handlers
│   ├── utils/                # Email, PDF, QR, transport, AI & token helpers
│   ├── .env.example          # Safe environment template (no real secrets)
│   ├── app.js                # Backend entry point
│   └── package.json
├── .gitignore
└── README.md
```

---

## Prerequisites

Install the following before running the project:
- **Node.js** (v18 or higher recommended) & **npm**
- **Python** (3.10 or higher) & **pip** (for `ai-service/`)
- **MongoDB** running locally on `mongodb://127.0.0.1:27017` (or a MongoDB connection URI)

---

## Environment Setup (No Sensitive Info in Git)

> **Security Note:** `.env` and `.env.local` are listed in `.gitignore`. Never commit real secrets, JWT keys, database passwords, or credentials to GitHub. Always keep placeholder values only in `server/.env.example`.

1. Copy `server/.env.example` to `server/.env`:

   **Linux / macOS / Git Bash:**
   ```bash
   cp server/.env.example server/.env
   ```

   **Windows PowerShell:**
   ```powershell
   Copy-Item server\.env.example server\.env
   ```

2. Open `server/.env` and replace the placeholder secrets (`JWT_SECRET`, `CLAIM_TOKEN_SECRET`) and `MONGO_URI` with your own local values:

   ```env
   PROJECT_NAME=Evanger
   PROJECT_DESCRIPTION=Full-Stack Event Management Platform
   NODE_ENV=development

   PORT=5000
   CLIENT_URL=http://localhost:5173

   MONGO_URI=mongodb://127.0.0.1:27017/eventflow

   JWT_SECRET=your_own_local_random_jwt_secret
   JWT_EXPIRE=30d
   CLAIM_TOKEN_SECRET=your_own_local_random_claim_secret
   CLAIM_TOKEN_TTL_HOURS=48

   AI_SERVICE_URL=http://127.0.0.1:8001
   LF_WEIGHT_VISUAL=0.75
   LF_WEIGHT_CATEGORY=0.10
   LF_WEIGHT_COLOR=0.05
   LF_WEIGHT_DESCRIPTION=0.05
   LF_WEIGHT_CONTEXT=0.05
   ```

3. *(Optional)* In `client/`, if your backend runs on a custom host/port instead of `http://localhost:5000`, create `client/.env` (untracked):
   ```env
   VITE_API_URL=http://localhost:5000
   ```

---

## How to Setup & Run Locally

### 1. Clone the Repository
```bash
git clone https://github.com/prajwalmeshram07/evanger.git
cd evanger
```

### 2. Install Dependencies

**Backend (`server/`):**
```bash
cd server
npm install
```

**Frontend (`client/`):**
```bash
cd ../client
npm install
```

**Local AI Service (`ai-service/`):**
```bash
cd ../ai-service
python -m venv .venv
# Windows PowerShell:
.\.venv\Scripts\Activate.ps1
# Linux / macOS:
# source .venv/bin/activate
pip install -r requirements.txt
```

### 3. Start MongoDB
Make sure your local MongoDB service is running on `127.0.0.1:27017` (or configure `MONGO_URI` in `server/.env`).

### 4. Start All 3 Services (3 Terminals)

**Terminal 1 — Local OpenCLIP AI Service (`http://127.0.0.1:8001`):**
```bash
cd ai-service
python -m uvicorn main:app --host 127.0.0.1 --port 8001
```
*(First startup downloads the OpenCLIP `ViT-B-32` weights locally; verify via `http://127.0.0.1:8001/health`.)*

**Terminal 2 — Backend API & Socket.IO Server (`http://localhost:5000`):**
```bash
cd server
npm run dev
```
*(Or `npm start` without nodemon.)*

**Terminal 3 — Frontend Client (`http://localhost:5173`):**
```bash
cd client
npm run dev
```

Open **`http://localhost:5173`** in your browser.

---

## Available Scripts

### Server (`server/`)
- `npm run dev` — Start Express + Socket.IO server with `nodemon`
- `npm start` — Start server with `node app.js`

### Client (`client/`)
- `npm run dev` — Start Vite development server
- `npm run build` — Build production bundle into `client/dist/`
- `npm run preview` — Preview production build
- `npm run lint` — Run ESLint checks

### AI Service (`ai-service/`)
- `python -m uvicorn main:app --host 127.0.0.1 --port 8001` — Start FastAPI OpenCLIP service
  - `GET /health` — Model, device (`cuda`/`cpu`), and weight status
  - `POST /embed` / `POST /embed-paths` — Generate normalized 512-dim embeddings
  - `POST /rank` — Visual + metadata similarity ranking
