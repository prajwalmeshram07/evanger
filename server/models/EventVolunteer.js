const mongoose = require('mongoose');

const eventVolunteerSchema = new mongoose.Schema({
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
  assignedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  volunteerRole: {
    type: String,
    enum: ['Registration Volunteer', 'Technical Volunteer', 'Stage Volunteer', 'Media Volunteer', 'Hospitality Volunteer', 'General Volunteer'],
    default: 'General Volunteer'
  },
  teamName: {
    type: String,
    trim: true
  },
  permissions: {
    canScanQR: { type: Boolean, default: true },
    canViewParticipants: { type: Boolean, default: true },
    canAccessVolunteerChat: { type: Boolean, default: true }
  }
}, {
  timestamps: true
});

// Ensure a user can only be assigned once per event
eventVolunteerSchema.index({ eventId: 1, userId: 1 }, { unique: true });

module.exports = mongoose.model('EventVolunteer', eventVolunteerSchema);
