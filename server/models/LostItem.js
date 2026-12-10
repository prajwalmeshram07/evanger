const mongoose = require('mongoose');

const CATEGORIES = [
  'Wallet',
  'Electronics',
  'Accessories',
  'Bags',
  'Documents',
  'Keys',
  'Clothing',
  'Others'
];

const lostItemSchema = new mongoose.Schema({
  reportedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  reporterRole: {
    type: String,
    enum: ['student', 'volunteer'],
    required: true
  },
  title: {
    type: String,
    required: [true, 'Item name is required'],
    trim: true,
    maxlength: 120
  },
  description: {
    type: String,
    required: [true, 'Description is required'],
    trim: true,
    maxlength: 2000
  },
  category: {
    type: String,
    enum: CATEGORIES,
    required: [true, 'Category is required'],
    index: true
  },
  color: {
    type: String,
    required: [true, 'Color is required'],
    trim: true,
    maxlength: 60
  },
  brand: {
    type: String,
    trim: true,
    maxlength: 80,
    default: ''
  },
  imageUrls: {
    type: [String],
    validate: {
      validator: (arr) => Array.isArray(arr) && arr.length > 0 && arr.length <= 5,
      message: 'Provide between 1 and 5 photographs'
    }
  },
  embedding: {
    type: [Number],
    select: false
  },
  lostDate: {
    type: Date,
    required: [true, 'Lost date is required']
  },
  location: {
    type: String,
    required: [true, 'Last-seen location is required'],
    trim: true,
    maxlength: 160
  },
  eventId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Event',
    default: null,
    index: true
  },
  status: {
    type: String,
    enum: ['OPEN', 'MATCH_FOUND', 'CLAIM_PENDING', 'CLOSED'],
    default: 'OPEN',
    index: true
  },
  matchCount: {
    type: Number,
    default: 0
  },
  lastMatchedAt: {
    type: Date,
    default: null
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

lostItemSchema.index({ reportedBy: 1, createdAt: -1 });
lostItemSchema.index({ status: 1, category: 1 });

module.exports = mongoose.model('LostItem', lostItemSchema);
module.exports.LOST_FOUND_CATEGORIES = CATEGORIES;
