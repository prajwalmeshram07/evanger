const mongoose = require('mongoose');

const teamInvitationSchema = new mongoose.Schema({
  teamId: {
    type: mongoose.Schema.ObjectId,
    ref: 'Team',
    required: true
  },
  email: {
    type: String,
    required: true,
    lowercase: true,
    trim: true
  },
  token: {
    type: String,
    required: true,
    unique: true
  },
  expiresAt: {
    type: Date,
    required: true
  },
  invitationStatus: {
    type: String,
    enum: ['pending', 'accepted', 'expired'],
    default: 'pending'
  }
}, {
  timestamps: true
});

// Automatically delete expired invitations after 24 hours of expiry to clean up
teamInvitationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 86400 });

module.exports = mongoose.model('TeamInvitation', teamInvitationSchema);
