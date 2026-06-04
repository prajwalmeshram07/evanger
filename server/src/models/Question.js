import mongoose from 'mongoose';

const answerSchema = new mongoose.Schema({
  answeredBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  content: {
    type: String,
    required: true,
    trim: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  }
});

const questionSchema = new mongoose.Schema({
  eventId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Event',
    required: false, // Can be college-wide or event-specific
  },
  title: {
    type: String,
    required: [true, 'Please provide a question title'],
    trim: true,
  },
  content: {
    type: String,
    required: [true, 'Please provide question details'],
    trim: true,
  },
  askedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  answers: [answerSchema],
  votes: {
    type: Number,
    default: 0,
  },
  upvotedBy: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  }],
  tags: [{
    type: String,
    trim: true,
  }]
}, {
  timestamps: true
});

// Index for full-text search on title and content
questionSchema.index({ title: 'text', content: 'text' });

const Question = mongoose.model('Question', questionSchema);
export default Question;
