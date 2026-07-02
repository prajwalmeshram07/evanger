const mongoose = require('mongoose');

const busTrackingSchema = new mongoose.Schema({
  eventId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Event",
    required: true
  },
  busNumber: {
    type: String,
    required: true
  },
  driverName: String,
  driverPhone: String,
  latitude: {
    type: Number,
    required: true
  },
  longitude: {
    type: Number,
    required: true
  },
  eta: String,
  startPoint: String,
  endPoint: String,
  timing: String
}, { timestamps: true });

module.exports = mongoose.model('BusTracking', busTrackingSchema);
