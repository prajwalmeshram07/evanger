const mongoose = require('mongoose');

const waitlistSchema = new mongoose.Schema({
  eventId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Event',
    required: true
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  participationType: {
    type: String,
    enum: ['solo', 'team'],
    required: true
  },
  teamName: String,
  teamSize: Number,
  teamEmails: [{
    type: String,
    lowercase: true,
    trim: true
  }],
  position: {
    type: Number,
    required: true
  }
}, { timestamps: true });

// Ensure a user can only be on the waitlist once per event
waitlistSchema.index({ eventId: 1, userId: 1 }, { unique: true });

module.exports = mongoose.model('Waitlist', waitlistSchema);
