const mongoose = require('mongoose');

const auditEntrySchema = new mongoose.Schema({
  action: { type: String, required: true },
  actorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  actorRole: { type: String, required: true },
  note: { type: String, default: '' },
  timestamp: { type: Date, default: Date.now }
}, { _id: false });

const claimSchema = new mongoose.Schema({
  lostItemId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'LostItem',
    required: true,
    index: true
  },
  foundItemId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'FoundItem',
    required: true,
    index: true
  },
  claimantId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  claimantRole: {
    type: String,
    enum: ['student', 'volunteer'],
    required: true
  },
  similarityScore: {
    type: Number,
    default: 0
  },
  scoreBreakdown: {
    visual: { type: Number, default: 0 },
    category: { type: Number, default: 0 },
    color: { type: Number, default: 0 },
    description: { type: Number, default: 0 },
    context: { type: Number, default: 0 }
  },
  tokenHash: {
    type: String,
    required: true,
    unique: true,
    select: false
  },
  // Encrypted at rest solely so the authenticated claimant can re-view their active QR/token before expiry
  tokenEncrypted: {
    type: String,
    select: false
  },
  tokenMasked: {
    type: String,
    default: ''
  },
  tokenExpiry: {
    type: Date,
    required: true,
    index: true
  },
  tokenUsedAt: {
    type: Date,
    default: null
  },
  expiryNotifiedAt: {
    type: Date,
    default: null
  },
  status: {
    type: String,
    enum: ['CLAIM_PENDING', 'COMPLETED', 'REJECTED', 'EXPIRED'],
    default: 'CLAIM_PENDING',
    index: true
  },
  rejectionReason: {
    type: String,
    trim: true,
    maxlength: 500,
    default: ''
  },
  reviewedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  reviewedAt: {
    type: Date,
    default: null
  },
  completedAt: {
    type: Date,
    default: null
  },
  auditLogs: {
    type: [auditEntrySchema],
    default: []
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

claimSchema.index({ status: 1, tokenExpiry: 1 });
claimSchema.index({ claimantId: 1, createdAt: -1 });
claimSchema.index({ foundItemId: 1, status: 1 });

module.exports = mongoose.model('Claim', claimSchema);
