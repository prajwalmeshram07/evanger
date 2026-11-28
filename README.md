# Evanger — Event Management Platform

**Evanger** is a full-stack event management platform built with React, Vite, Node.js, Express, MongoDB, and Socket.IO. It supports event creation, participant registrations, waitlists, team management, QR-code attendance scanning, real-time community chat and voice rooms, live bus tracking, volunteer management, Q&A forums, analytics, and automated PDF certificate generation.

---

## Tech Stack

### Frontend (`client/`)
- **React 19** + **Vite**
- **Tailwind CSS**
- **Redux Toolkit** & **React Router**
- **Axios** for REST API calls
- **Socket.IO Client** for real-time updates, chat, notifications, and WebRTC signaling
- **HTML5-QRCode** for QR ticket scanning
- **Leaflet / React-Leaflet** for live bus tracking maps
- **Recharts** for analytics dashboards

### Backend (`server/`)
- **Node.js** + **Express 5**
- **MongoDB** with **Mongoose**
- **Socket.IO** for real-time community chat, voice room signaling, and live notifications
- **JSON Web Tokens (JWT)** & **bcryptjs** for authentication
- **Multer** for file uploads (banners, certificate templates)
- **PDFKit** & **QRCode** for ticket QR codes and PDF certificates
- **Nodemailer** (configured with Ethereal test SMTP for development ticket previews)
- **node-cron** for scheduled team expiry checks

---

## Project Structure

```text
evanger/
├── client/                 # React + Vite frontend
│   ├── public/             # Static public assets & images
│   ├── src/
│   │   ├── components/     # Reusable UI components & 3D/theme elements
│   │   ├── context/        # Theme context
│   │   ├── layouts/        # Dashboard layout
│   │   ├── pages/          # Application pages & role dashboards
│   │   └── store/          # Redux store & slices
│   └── package.json
├── server/                 # Node.js + Express backend
│   ├── assets/             # Default certificate template assets
│   ├── config/             # MongoDB connection setup
│   ├── controllers/        # Route controllers
│   ├── cron/               # Scheduled jobs (team expiry)
│   ├── middleware/         # Auth & upload middleware
│   ├── models/             # Mongoose schemas
│   ├── public/             # Uploaded banners & generated certificates
│   ├── routes/             # API route definitions
│   ├── utils/              # Email, PDF, QR, waitlist, community helpers
│   ├── .env.example        # Safe environment variable template
│   ├── app.js              # Express & Socket.IO server entry point
│   └── package.json
└── .gitignore
```

---

## Prerequisites

Make sure the following are installed on your system:
- **Node.js** (v18 or higher recommended)
- **npm**
- **MongoDB** running locally (`mongodb://127.0.0.1:27017`) or a MongoDB connection URI

---

## Environment Setup

1. Navigate to the `server` folder and create a `.env` file (or copy `server/.env.example` to `server/.env`):

   ```bash
   cd server
   cp .env.example .env
   ```

   On Windows PowerShell:
   ```powershell
   cd server
   Copy-Item .env.example .env
   ```

2. Review `server/.env` and update values for your environment if needed:

   ```env
   PROJECT_NAME=Evanger
   PROJECT_DESCRIPTION=Full-Stack Event Management Platform
   NODE_ENV=development

   PORT=5000
   CLIENT_URL=http://localhost:5173

   MONGO_URI=mongodb://127.0.0.1:27017/eventflow

   JWT_SECRET=replace_with_a_strong_random_secret
   JWT_EXPIRE=30d
   ```

   > **Security Note:** `.env` is listed in `.gitignore`. Never commit real secrets, API keys, or database credentials to GitHub.

---

## How to Run the Project

### 1. Install Dependencies

Open two terminals (or run sequentially):

**Backend:**
```bash
cd server
npm install
```

**Frontend:**
```bash
cd client
npm install
```

### 2. Start MongoDB

Ensure your local MongoDB service is running on `127.0.0.1:27017` (or set `MONGO_URI` in `server/.env`).

### 3. Start the Backend Server

From the `server/` directory:
```bash
npm run dev
```
Or without nodemon:
```bash
npm start
```
The backend API and Socket.IO server will start on **`http://localhost:5000`**.

### 4. Start the Frontend Client

In a separate terminal, from the `client/` directory:
```bash
npm run dev
```
The frontend will start on **`http://localhost:5173`** (or the next available Vite port shown in the terminal).

### 5. Build Frontend for Production (Optional)

```bash
cd client
npm run build
```

---

## Available Scripts

### Server (`server/`)
- `npm run dev` — Start the Express + Socket.IO server with `nodemon` (auto-reload)
- `npm start` — Start the server with `node app.js`

### Client (`client/`)
- `npm run dev` — Start Vite development server
- `npm run build` — Build production bundle into `client/dist/`
- `npm run preview` — Preview the production build locally
- `npm run lint` — Run ESLint checks
