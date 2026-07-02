const mongoose = require('mongoose');

const registrationSchema = new mongoose.Schema({
  event: {
    type: mongoose.Schema.ObjectId,
    ref: 'Event',
    required: true
  },
  student: {
    type: mongoose.Schema.ObjectId,
    ref: 'User',
    required: true
  },
  participationType: {
    type: String,
    enum: ['solo', 'team'],
    required: true
  },
  teamId: {
    type: mongoose.Schema.ObjectId,
    ref: 'Team'
  },
  teamName: {
    type: String
  },
  isTeamLeader: {
    type: Boolean,
    default: false
  },
  ticketNumber: {
    type: String,
    unique: true
  },
  qrCode: String,
  registrationStatus: {
    type: String,
    enum: ['registered', 'cancelled'],
    default: 'registered'
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Registration', registrationSchema);
