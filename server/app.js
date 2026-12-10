require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');

// Route files
const authRoutes = require('./routes/auth.routes');
const eventRoutes = require('./routes/event.routes');
const registrationRoutes = require('./routes/registration.routes');
const waitlistRoutes = require('./routes/waitlist.routes');
const attendanceRoutes = require('./routes/attendance.routes');
const analyticsRoutes = require('./routes/analytics.routes');
const forumRoutes = require('./routes/forum.routes');
const certificateRoutes = require('./routes/certificate.routes');
const busRoutes = require('./routes/bus.routes');
const communityRoutes = require('./routes/community.routes');
const taskRoutes = require('./routes/task.routes');
const volunteerRoutes = require('./routes/volunteer.routes');
const userRoutes = require('./routes/user.routes');
const notificationRoutes = require('./routes/notification.routes');
const teamRoutes = require('./routes/team.routes');
const transportRoutes = require('./routes/transport.routes');
const lostFoundAdminRoutes = require('./routes/lostFoundAdmin.routes');
const lostFoundRoutes = require('./routes/lostFound.routes');
const adminLostFoundAnalyticsRoutes = require('./routes/adminLostFoundAnalytics.routes');

// Connect to database
connectDB();

const app = express();

// Body parser
app.use(express.json());

// Enable CORS
app.use(cors());

// Serve static files (Certificates)
const path = require('path');
app.use(express.static(path.join(__dirname, 'public')));

// Mount routers
app.use('/api/auth', authRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/registrations', registrationRoutes);
app.use('/api/waitlist', waitlistRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/forum', forumRoutes);
app.use('/api/certificates', certificateRoutes);
app.use('/api/bus', busRoutes);
app.use('/api/community', communityRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/volunteers', volunteerRoutes);
app.use('/api/users', userRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/teams', teamRoutes);
app.use('/api/transport', transportRoutes);
app.use('/api/lost-found-admin', lostFoundAdminRoutes);
app.use('/api/lost-found', lostFoundRoutes);
app.use('/api/admin/analytics', adminLostFoundAnalyticsRoutes);

const PORT = process.env.PORT || 5000;

const http = require('http');
const jwt = require('jsonwebtoken');
const { Server } = require('socket.io');
const Channel = require('./models/Channel');
const Community = require('./models/Community');
const CommunityMessage = require('./models/CommunityMessage');
const { getUserEventChatRole } = require('./utils/community.service');

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE']
  }
});

// Extract authenticated userId from socket handshake token when available
io.use((socket, next) => {
  const token = socket.handshake?.auth?.token;
  if (token) {
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secret123');
      socket.userId = decoded.id;
    } catch {
      // Unauthenticated socket; community room joins will be blocked
    }
  }
  next();
});

async function canAccessChannel(channelId, userId) {
  if (!channelId || !userId) return null;
  const channel = await Channel.findById(channelId).select('communityId').lean();
  if (!channel) return null;
  const community = await Community.findById(channel.communityId).select('eventId').lean();
  if (!community) return null;
  return await getUserEventChatRole(community.eventId, userId);
}

io.on('connection', (socket) => {
  console.log('Client connected to socket:', socket.id);
  
  socket.on('join_event', (eventId) => {
    socket.join(eventId);
    console.log(`Socket ${socket.id} joined event ${eventId}`);
  });

  socket.on('join_user', (userId) => {
    socket.join(userId);
    console.log(`Socket ${socket.id} joined personal user room ${userId}`);
  });

  // Community Room Events (strictly verified per event)
  socket.on('join_community', async (communityId) => {
    try {
      const comm = await Community.findById(communityId).select('eventId').lean();
      if (!comm) return;
      const role = await getUserEventChatRole(comm.eventId, socket.userId);
      if (!role) return;
      socket.join(`community_${communityId}`);
    } catch (err) {
      console.error('join_community error:', err.message);
    }
  });

  socket.on('leave_community', (communityId) => {
    socket.leave(`community_${communityId}`);
  });

  socket.on('join_channel', async (channelId) => {
    try {
      const role = await canAccessChannel(channelId, socket.userId);
      if (!role) {
        socket.emit('community_error', { message: 'Access denied to this event channel.' });
        return;
      }
      socket.join(String(channelId));
      console.log(`Socket ${socket.id} joined channel ${channelId}`);
    } catch (err) {
      console.error('join_channel error:', err.message);
    }
  });

  socket.on('leave_channel', (channelId) => {
    socket.leave(String(channelId));
    console.log(`Socket ${socket.id} left channel ${channelId}`);
  });

  socket.on('send_message', async (data) => {
    try {
      if (!data?.channelId || !data?.text?.trim()) return;
      const role = await canAccessChannel(data.channelId, socket.userId);
      if (!role) {
        socket.emit('community_error', { message: 'Access denied: not a member of this event chat.' });
        return;
      }

      const saved = await CommunityMessage.create({
        channelId: data.channelId,
        senderId: socket.userId,
        text: data.text.trim(),
      });
      await saved.populate('senderId', 'name profilePicture role');

      io.to(String(data.channelId)).emit('receive_message', {
        ...saved.toObject(),
        senderCommunityRole: role,
      });
    } catch (err) {
      console.error('send_message error:', err.message);
    }
  });

  // WebRTC Signaling for Voice Rooms
  socket.on('join_voice', async ({ channelId, userId }) => {
    try {
      const role = await canAccessChannel(channelId, socket.userId || userId);
      if (!role) return;
      socket.join(`voice_${channelId}`);
      socket.to(`voice_${channelId}`).emit('user_joined_voice', { userId: socket.userId || userId, socketId: socket.id });
    } catch (err) {
      console.error('join_voice error:', err.message);
    }
  });

  socket.on('leave_voice', ({ channelId, userId }) => {
    socket.leave(`voice_${channelId}`);
    socket.to(`voice_${channelId}`).emit('user_left_voice', { userId, socketId: socket.id });
  });

  socket.on('webrtc_offer', (data) => {
    socket.to(data.targetSocketId).emit('webrtc_offer', {
      offer: data.offer,
      senderSocketId: socket.id
    });
  });

  socket.on('webrtc_answer', (data) => {
    socket.to(data.targetSocketId).emit('webrtc_answer', {
      answer: data.answer,
      senderSocketId: socket.id
    });
  });

  socket.on('webrtc_ice_candidate', (data) => {
    socket.to(data.targetSocketId).emit('webrtc_ice_candidate', {
      candidate: data.candidate,
      senderSocketId: socket.id
    });
  });

  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
    // Ideally, we'd also handle leaving voice channels and broadcasting user_left_voice here
  });
});

app.set('io', io); // Make io accessible in controllers

// Initialize Live Multi-Bus Transport Socket Engine
const { initTransportSocket } = require('./socket/transportSocket');
initTransportSocket(io);

// Initialize Cron Jobs
const initTeamExpiryCron = require('./cron/teamExpiry');
initTeamExpiryCron(io);
const initLostFoundExpiryCron = require('./cron/lostFoundExpiry');
initLostFoundExpiryCron(io);

server.listen(PORT, console.log(`Server running on port ${PORT}`));
