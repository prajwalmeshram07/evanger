const mongoose = require('mongoose');

const channelSchema = new mongoose.Schema({
  communityId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Community',
    required: true
  },
  name: {
    type: String,
    required: true
  },
  type: {
    type: String,
    enum: ['text', 'voice', 'announcement', 'qna', 'resource'],
    default: 'text'
  },
  category: {
    type: String, // e.g., "General", "Team", "Voice Rooms"
    default: 'General'
  },
  permissions: {
    read: [{ type: String }], // Array of roles allowed to read (e.g. 'Organizer', 'Participant')
    write: [{ type: String }] // Array of roles allowed to write
  },
  isPrivate: {
    type: Boolean,
    default: false
  },
  allowedUsers: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }]
}, { timestamps: true });

module.exports = mongoose.model('Channel', channelSchema);
