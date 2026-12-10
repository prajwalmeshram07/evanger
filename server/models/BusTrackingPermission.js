const mongoose = require('mongoose');

const busTrackingPermissionSchema = new mongoose.Schema({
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
  assignmentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'BusAssignment',
    required: true,
  },
  volunteerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  canTrackGPS: {
    type: Boolean,
    default: false,
  },
  permissionStatus: {
    type: String,
    enum: ['pending', 'granted', 'revoked'],
    default: 'pending',
  },
  grantedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
  },
  grantedAt: {
    type: Date,
    default: null,
  },
  revokedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
  },
  revokedAt: {
    type: Date,
    default: null,
  },
  revokeReason: {
    type: String,
    trim: true,
    default: '',
  },
}, { timestamps: true });

busTrackingPermissionSchema.index({ busId: 1, volunteerId: 1 }, { unique: true });

module.exports = mongoose.model('BusTrackingPermission', busTrackingPermissionSchema);
