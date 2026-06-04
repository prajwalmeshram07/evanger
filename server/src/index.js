import express from 'express';
import http from 'http';
import dotenv from 'dotenv';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';

// Configuration imports
import connectDB from './config/db.js';
import { initRedis } from './config/redis.js';
import { initSocket } from './config/socket.js';
import logger from './utils/logger.js';

// Route imports
import authRoutes from './routes/authRoutes.js';
import eventRoutes from './routes/eventRoutes.js';

import qaRoutes from './routes/qaRoutes.js';
import registrationRoutes from './routes/registrationRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import chatRoutes from './routes/chatRoutes.js';
import volunteerRoutes from './routes/volunteerRoutes.js';
import attendanceRoutes from './routes/attendance.routes.js';
import chatbotRoutes from './routes/chatbotRoutes.js';

// Middleware imports
import errorHandler from './middleware/error.js';

// Load environment variables
dotenv.config();

// Connect Database
connectDB();

// Initialize Redis client / Memory cache fallback
initRedis();

const app = express();
const server = http.createServer(app);

// Initialize Socket.io
initSocket(server);

// Security Middlewares
app.use(helmet());
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  credentials: true
}));

// Rate limiting removed for development testing

// Body Parser
app.use(express.json());

// Routes Mount
app.use('/api/auth', authRoutes);
app.use('/api/events', eventRoutes);

app.use('/api/questions', qaRoutes);
app.use('/api/registrations', registrationRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/volunteers', volunteerRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/chatbot', chatbotRoutes);

// Base route
app.get('/', (req, res) => {
  res.send('evanger API is running...');
});

// Central Error Handler
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
  logger.info(`Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
});
