const mongoose = require('mongoose');

const busAssignmentSchema = new mongoose.Schema({
  eventId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Event',
    required: true,
    index: true,
  },
  busId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Bus',
    required: true,
    index: true,
  },
  volunteerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  assignedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  status: {
    type: String,
    enum: ['assigned', 'unassigned'],
    default: 'assigned',
  },
  assignedAt: {
    type: Date,
    default: Date.now,
  },
  unassignedAt: {
    type: Date,
    default: null,
  },
  notes: {
    type: String,
    trim: true,
    default: '',
  },
}, { timestamps: true });

// One active volunteer assignment per bus, and one active bus per volunteer per event
busAssignmentSchema.index(
  { busId: 1, status: 1 },
  { unique: true, partialFilterExpression: { status: 'assigned' } }
);
busAssignmentSchema.index(
  { eventId: 1, volunteerId: 1, status: 1 },
  { unique: true, partialFilterExpression: { status: 'assigned' } }
);

module.exports = mongoose.model('BusAssignment', busAssignmentSchema);
