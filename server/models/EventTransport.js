const mongoose = require('mongoose');

const pickupPointSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
  },
  address: {
    type: String,
    trim: true,
    default: '',
  },
  latitude: {
    type: Number,
    min: -90,
    max: 90,
    default: null,
  },
  longitude: {
    type: Number,
    min: -180,
    max: 180,
    default: null,
  },
  scheduledTime: {
    type: String,
    trim: true,
    default: '',
  },
}, { _id: true });

const eventTransportSchema = new mongoose.Schema({
  eventId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Event',
    required: true,
    unique: true,
  },
  organizerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  destinationName: {
    type: String,
    required: true,
    trim: true,
  },
  destinationAddress: {
    type: String,
    trim: true,
    default: '',
  },
  destinationLat: {
    type: Number,
    min: -90,
    max: 90,
    default: null,
  },
  destinationLng: {
    type: Number,
    min: -180,
    max: 180,
    default: null,
  },
  pickupPoints: [pickupPointSchema],
  trackingWindowStart: {
    type: Date,
    default: null,
  },
  trackingWindowEnd: {
    type: Date,
    default: null,
  },
  isSessionClosed: {
    type: Boolean,
    default: false,
  },
  closedAt: {
    type: Date,
    default: null,
  },
  closedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
  },
  notes: {
    type: String,
    trim: true,
    default: '',
  },
}, { timestamps: true });

module.exports = mongoose.model('EventTransport', eventTransportSchema);
