const mongoose = require('mongoose');

const eventSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Please add a title'],
    trim: true,
    maxlength: [100, 'Title can not be more than 100 characters']
  },
  description: {
    type: String,
    required: [true, 'Please add a description'],
    maxlength: [1000, 'Description can not be more than 1000 characters']
  },
  category: {
    type: String,
    required: [true, 'Please add a category']
  },
  status: {
    type: String,
    enum: ['pending', 'accepted', 'rejected', 'ended'],
    default: 'pending'
  },
  isRegistrationPublished: {
    type: Boolean,
    default: false
  },
  isRegistrationClosed: {
    type: Boolean,
    default: false
  },
  registrationFormConfig: {
    requireName: { type: Boolean, default: true },
    requireEnrollment: { type: Boolean, default: true },
    requireBranch: { type: Boolean, default: true },
    allowSolo: { type: Boolean, default: true },
    allowTeam: { type: Boolean, default: true },
    maxTeamSize: { type: Number, default: 4 }
  },
  registeredCount: {
    type: Number,
    default: 0
  },
  volunteers: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  date: {
    type: Date,
    required: [true, 'Please add a date']
  },
  time: {
    type: String,
    required: [true, 'Please add a time']
  },
  venue: {
    type: String,
    required: [true, 'Please add a venue']
  },
  capacity: {
    type: Number,
    required: [true, 'Please add capacity']
  },
  registrationDeadline: {
    type: Date,
    required: [true, 'Please add registration deadline']
  },
  bannerImage: {
    type: String,
    default: 'no-photo.jpg'
  },
  certificateTemplate: {
    type: String,
    default: null
  },
  organizer: {
    type: mongoose.Schema.ObjectId,
    ref: 'User',
    required: true
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Event', eventSchema);
