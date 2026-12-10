const mongoose = require('mongoose');

const lostFoundAdminSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true
  },
  permissions: {
    canUploadFoundItems: { type: Boolean, default: true },
    canManageLostReports: { type: Boolean, default: true },
    canVerifyClaims: { type: Boolean, default: true },
    canManageHandover: { type: Boolean, default: true },
    canViewAnalytics: { type: Boolean, default: true }
  },
  isActive: {
    type: Boolean,
    default: true,
    index: true
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('LostFoundAdmin', lostFoundAdminSchema);
