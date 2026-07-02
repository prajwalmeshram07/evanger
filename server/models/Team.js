const mongoose = require('mongoose');

const teamSchema = new mongoose.Schema({
  eventId: {
    type: mongoose.Schema.ObjectId,
    ref: 'Event',
    required: true
  },
  teamName: {
    type: String,
    required: true,
    trim: true
  },
  teamSize: {
    type: Number,
    required: true,
    min: 2
  },
  leaderId: {
    type: mongoose.Schema.ObjectId,
    ref: 'User',
    required: true
  },
  status: {
    type: String,
    enum: ['pending', 'confirmed', 'expired', 'cancelled'],
    default: 'pending'
  },
  approvalDeadline: {
    type: Date,
    required: true
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Team', teamSchema);
