# Evanger

Evanger is a full-stack Event Management Application that provides a comprehensive platform for managing events, registrations, and more. 

## Tech Stack

**Frontend:**
- React (with Vite)
- HTML5 QR Code for ticket scanning
- Canvas Confetti for animations
- Lucide React for icons
- Socket.io Client for real-time updates

**Backend:**
- Node.js & Express
- MongoDB (with Mongoose)
- Redis for caching and session management
- Socket.io for real-time bi-directional event communication
- JSON Web Token (JWT) for authentication
- Nodemailer for email notifications
- Zod for validation
- @google/generative-ai for AI Chatbot integration

## Features
- User authentication and authorization.
- Event creation, updating, and viewing.
- QR Code ticket generation and scanning.
- Real-time updates via WebSockets.
- Integrated AI Chatbot.

## Getting Started

### Prerequisites
- Node.js (v18+)
- MongoDB server running locally or MongoDB Atlas connection
- Redis server running locally or remote
- A Google Gemini API key for the AI Chatbot

### Installation

1. **Clone the repository:**
   ```bash
   git clone https://github.com/prajwalmeshram07/evanger.git
   cd evanger
   ```

2. **Install Server Dependencies:**
   ```bash
   cd server
   npm install
   ```

3. **Install Client Dependencies:**
   ```bash
   cd ../client
   npm install
   ```

### Environment Variables

Create a `.env` file in the `server` directory and configure your environment variables. **Do not commit your API keys.**

Example `.env` format:

```env
PORT=5000
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
REDIS_URL=your_redis_connection_string
GEMINI_API_KEY=your_gemini_api_key_here
```

### Running the Application

1. **Start the backend server:**
   ```bash
   cd server
   npm run dev
   ```

2. **Start the frontend application:**
   ```bash
   cd client
   npm run dev
   ```

The frontend will be available at `http://localhost:5173` (or depending on Vite's port allocation) and the backend will run on `http://localhost:5000`.
