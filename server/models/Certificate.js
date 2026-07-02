const mongoose = require('mongoose');

const certificateSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },
  eventId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Event",
    required: true
  },
  certificateId: {
    type: String,
    required: true,
    unique: true
  },
  certificateUrl: {
    type: String,
    required: true
  }
}, { timestamps: true });

module.exports = mongoose.model('Certificate', certificateSchema);
