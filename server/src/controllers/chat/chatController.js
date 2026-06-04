import ChatRoom from '../../models/ChatRoom.js';
import Message from '../../models/Message.js';
import { getIO } from '../../config/socket.js';

// @desc    Get user's chat rooms
// @route   GET /api/chat/rooms
// @access  Private
export const getChatRooms = async (req, res, next) => {
  try {
    const rooms = await ChatRoom.find({ members: req.user.id })
      .populate('eventId', 'title date status')
      .populate('pinnedMessage')
      .sort({ updatedAt: -1 });

    res.status(200).json({ success: true, count: rooms.length, rooms });
  } catch (error) {
    next(error);
  }
};

// @desc    Get messages for a room
// @route   GET /api/chat/rooms/:roomId/messages
// @access  Private
export const getRoomMessages = async (req, res, next) => {
  try {
    const roomId = req.params.roomId;
    
    // Verify user is member of room
    const room = await ChatRoom.findById(roomId);
    if (!room) {
      return res.status(404).json({ success: false, message: 'Chat room not found' });
    }
    if (!room.members.includes(req.user.id)) {
      return res.status(403).json({ success: false, message: 'You are not a member of this chat room' });
    }

    const messages = await Message.find({ roomId })
      .populate('senderId', 'name role photo')
      .sort({ createdAt: 1 });

    res.status(200).json({ success: true, count: messages.length, messages });
  } catch (error) {
    next(error);
  }
};

// @desc    Post a new message to a room
// @route   POST /api/chat/rooms/:roomId/messages
// @access  Private
export const postMessage = async (req, res, next) => {
  try {
    const roomId = req.params.roomId;
    const { text, attachments } = req.body;

    const room = await ChatRoom.findById(roomId);
    if (!room) {
      return res.status(404).json({ success: false, message: 'Chat room not found' });
    }
    if (!room.members.includes(req.user.id)) {
      return res.status(403).json({ success: false, message: 'You are not a member of this chat room' });
    }

    // Save message
    const message = await Message.create({
      roomId,
      senderId: req.user.id,
      text: text || '',
      attachments: attachments || [],
      readBy: [req.user.id]
    });

    const populatedMessage = await Message.findById(message._id)
      .populate('senderId', 'name role photo');

    // Broadcast message via Socket.io
    const io = getIO();
    if (io) {
      io.to(roomId).emit('new_message', populatedMessage);
    }

    // Update room updatedAt
    room.updatedAt = Date.now();
    await room.save();

    res.status(201).json({ success: true, message: populatedMessage });
  } catch (error) {
    next(error);
  }
};
