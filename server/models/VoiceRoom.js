const mongoose = require('mongoose');

const voiceRoomSchema = new mongoose.Schema({
  channelId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Channel',
    required: true,
    unique: true
  },
  activeUsers: [{
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    socketId: String,
    joinedAt: { type: Date, default: Date.now },
    isMuted: { type: Boolean, default: false },
    isScreenSharing: { type: Boolean, default: false }
  }]
}, { timestamps: true });

module.exports = mongoose.model('VoiceRoom', voiceRoomSchema);
