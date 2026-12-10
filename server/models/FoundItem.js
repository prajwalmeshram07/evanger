const mongoose = require('mongoose');
const { LOST_FOUND_CATEGORIES } = require('./LostItem');

const foundItemSchema = new mongoose.Schema({
  uploadedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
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
    enum: LOST_FOUND_CATEGORIES,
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
  foundDate: {
    type: Date,
    default: Date.now
  },
  foundLocation: {
    type: String,
    trim: true,
    maxlength: 160,
    default: ''
  },
  eventId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Event',
    default: null,
    index: true
  },
  storageLocation: {
    type: String,
    required: [true, 'Storage location / Lost & Found room reference is required'],
    trim: true,
    maxlength: 160
  },
  privateDetails: {
    type: String,
    trim: true,
    maxlength: 1000,
    default: '',
    select: false
  },
  status: {
    type: String,
    enum: ['AVAILABLE', 'CLAIM_IN_PROGRESS', 'RETURNED', 'ARCHIVED'],
    default: 'AVAILABLE',
    index: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

foundItemSchema.index({ status: 1, category: 1, createdAt: -1 });
foundItemSchema.index({ eventId: 1, status: 1 });

module.exports = mongoose.model('FoundItem', foundItemSchema);
