const mongoose = require('mongoose');

const trailPointSchema = new mongoose.Schema({
  lat: { type: Number, required: true },
  lng: { type: Number, required: true },
  ts: { type: Date, default: Date.now },
}, { _id: false });

const busLocationSchema = new mongoose.Schema({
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
    unique: true,
  },
  volunteerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
  },
  latitude: {
    type: Number,
    required: true,
    min: -90,
    max: 90,
  },
  longitude: {
    type: Number,
    required: true,
    min: -180,
    max: 180,
  },
  accuracy: {
    type: Number,
    min: 0,
    default: null,
  },
  speed: {
    type: Number,
    min: 0,
    default: null,
  },
  heading: {
    type: Number,
    min: 0,
    max: 360,
    default: null,
  },
  remainingDistanceKm: {
    type: Number,
    min: 0,
    default: null,
  },
  etaMinutes: {
    type: Number,
    min: 0,
    default: null,
  },
  etaText: {
    type: String,
    default: 'Calculating...',
  },
  gpsTimestamp: {
    type: Date,
    default: Date.now,
  },
  lastUpdatedAt: {
    type: Date,
    default: Date.now,
  },
  recentTrail: {
    type: [trailPointSchema],
    default: [],
  },
}, { timestamps: true });

module.exports = mongoose.model('BusLocation', busLocationSchema);
