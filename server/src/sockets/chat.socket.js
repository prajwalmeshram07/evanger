import Message from '../models/Message.js';
import ChatRoom from '../models/ChatRoom.js';
import logger from '../utils/logger.js';

export const registerChatSockets = (io, socket) => {
  // Join Room
  socket.on('join_room', (roomId) => {
    socket.join(roomId);
    logger.info(`Socket ${socket.id} joined chat room: ${roomId}`);
  });

  // Leave Room
  socket.on('leave_room', (roomId) => {
    socket.leave(roomId);
    logger.info(`Socket ${socket.id} left chat room: ${roomId}`);
  });

  // Typing Indicators
  socket.on('typing', ({ roomId, userName }) => {
    socket.to(roomId).emit('user_typing', { userName, roomId });
  });

  socket.on('stop_typing', ({ roomId, userName }) => {
    socket.to(roomId).emit('user_stop_typing', { userName, roomId });
  });

  // Pin Message
  socket.on('pin_message', async ({ messageId, roomId, userId }) => {
    try {
      // Find the message
      const message = await Message.findById(messageId);
      if (!message) return;

      // Update current room pinned message reference
      await ChatRoom.findByIdAndUpdate(roomId, { pinnedMessage: messageId });
      
      // Update message flags
      message.isPinned = true;
      await message.save();

      io.to(roomId).emit('message_pinned', { messageId, roomId, message });
    } catch (err) {
      logger.error(`Error pinning message: ${err.message}`);
    }
  });

  // Add Emojis Reactions
  socket.on('add_reaction', async ({ messageId, roomId, userId, emoji }) => {
    try {
      if (!userId) return;
      const message = await Message.findById(messageId);
      if (!message) return;

      // Check if user already reacted with this emoji
      const existingReactionIndex = message.reactions.findIndex(
        r => r.userId.toString() === userId.toString()
      );

      if (existingReactionIndex > -1) {
        // Toggle or change emoji
        if (message.reactions[existingReactionIndex].emoji === emoji) {
          message.reactions.splice(existingReactionIndex, 1); // remove if identical
        } else {
          message.reactions[existingReactionIndex].emoji = emoji; // update
        }
      } else {
        message.reactions.push({ userId, emoji });
      }

      await message.save();

      io.to(roomId).emit('reaction_updated', {
        messageId,
        roomId,
        reactions: message.reactions
      });
    } catch (err) {
      logger.error(`Error adding reaction: ${err.message}`);
    }
  });

  // Read Receipts Mark
  socket.on('read_message', async ({ messageId, roomId, userId }) => {
    try {
      if (!userId) return;
      const message = await Message.findById(messageId);
      if (!message) return;

      if (!message.readBy.includes(userId)) {
        message.readBy.push(userId);
        await message.save();

        io.to(roomId).emit('message_read_receipt', {
          messageId,
          roomId,
          readBy: message.readBy
        });
      }
    } catch (err) {
      logger.error(`Error marking message read receipt: ${err.message}`);
    }
  });
};
