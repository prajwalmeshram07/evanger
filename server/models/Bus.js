const mongoose = require('mongoose');

const locationPointSchema = new mongoose.Schema({
  name: {
    type: String,
    trim: true,
    default: '',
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
}, { _id: false });

const busSchema = new mongoose.Schema({
  eventId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Event',
    required: true,
    index: true,
  },
  busNumber: {
    type: String,
    required: [true, 'Bus number is required'],
    trim: true,
  },
  registrationNumber: {
    type: String,
    required: [true, 'Bus registration number is required'],
    trim: true,
  },
  busName: {
    type: String,
    trim: true,
    default: '',
  },
  capacity: {
    type: Number,
    required: true,
    min: [1, 'Capacity must be at least 1'],
    default: 40,
  },
  passengerCount: {
    type: Number,
    min: 0,
    default: 0,
  },
  pickupLocation: {
    type: locationPointSchema,
    default: () => ({}),
  },
  waypoints: [locationPointSchema],
  destinationLocation: {
    type: locationPointSchema,
    default: () => ({}),
  },
  driverName: {
    type: String,
    trim: true,
    default: '',
  },
  driverPhone: {
    type: String,
    trim: true,
    default: '',
  },
  markerColor: {
    type: String,
    default: '#B6F500',
  },
  trackingStatus: {
    type: String,
    enum: ['not_started', 'active', 'paused', 'arrived', 'offline', 'stopped'],
    default: 'not_started',
  },
  isTrackingEnabled: {
    type: Boolean,
    default: false,
  },
  trackingStartedAt: {
    type: Date,
    default: null,
  },
  trackingStoppedAt: {
    type: Date,
    default: null,
  },
  startedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
}, { timestamps: true });

busSchema.index({ eventId: 1, busNumber: 1 }, { unique: true });

module.exports = mongoose.model('Bus', busSchema);
