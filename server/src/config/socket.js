import { Server } from 'socket.io';
import logger from '../utils/logger.js';
import { registerChatSockets } from '../sockets/chat.socket.js';

let io = null;

export const initSocket = (server) => {
  io = new Server(server, {
    cors: {
      origin: process.env.CLIENT_URL || 'http://localhost:5173',
      methods: ['GET', 'POST', 'PUT', 'DELETE'],
      credentials: true
    }
  });

  io.on('connection', (socket) => {
    logger.info(`Socket client connected: ${socket.id}`);

    // Register Chat Sockets
    registerChatSockets(io, socket);

    socket.on('join_event', (eventId) => {
      socket.join(eventId);
      logger.info(`Socket ${socket.id} joined event room: ${eventId}`);
    });

    socket.on('leave_event', (eventId) => {
      socket.leave(eventId);
      logger.info(`Socket ${socket.id} left event room: ${eventId}`);
    });

    socket.on('disconnect', () => {
      logger.info(`Socket client disconnected: ${socket.id}`);
    });
  });

  return io;
};

export const getIO = () => {
  return io;
};

export const emitEvent = (eventName, data) => {
  if (io) {
    io.emit(eventName, data);
  } else {
    logger.warn('Socket.io is not initialized. Cannot emit event.');
  }
};

export const emitToRoom = (roomName, eventName, data) => {
  if (io) {
    io.to(roomName).emit(eventName, data);
  } else {
    logger.warn('Socket.io is not initialized. Cannot emit to room.');
  }
};
