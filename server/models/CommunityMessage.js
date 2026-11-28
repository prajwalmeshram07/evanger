const mongoose = require('mongoose');

const communityMessageSchema = new mongoose.Schema({
  channelId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Channel',
    required: true
  },
  senderId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  text: {
    type: String,
    required: true
  },
  attachments: [{
    url: String,
    type: { type: String }, // 'image', 'file'
    name: String
  }],
  reactions: [{
    emoji: String,
    users: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }]
  }],
  replyTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'CommunityMessage'
  },
  threadId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'CommunityMessage' // If this message is part of a thread, it references the parent message
  },
  isPinned: {
    type: Boolean,
    default: false
  }
}, { timestamps: true });

module.exports = mongoose.model('CommunityMessage', communityMessageSchema);
