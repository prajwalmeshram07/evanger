const Question = require('../models/Question');
const Answer = require('../models/Answer');

// @desc    Ask a question
// @route   POST /api/forum/question
// @access  Private (Student)
exports.askQuestion = async (req, res, next) => {
  try {
    const question = await Question.create({
      ...req.body,
      askedBy: req.user.id
    });
    res.status(201).json({ success: true, data: question });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
};

// @desc    Get questions for event
// @route   GET /api/forum/questions/:eventId
// @access  Public/Private
exports.getQuestions = async (req, res, next) => {
  try {
    const questions = await Question.find({ eventId: req.params.eventId })
      .populate('askedBy', 'name')
      .sort('-createdAt');
      
    // Fetch answers for all questions
    const qIds = questions.map(q => q._id);
    const answers = await Answer.find({ questionId: { $in: qIds } }).populate('answeredBy', 'name role');

    const formatted = questions.map(q => {
      const qAnswers = answers.filter(a => a.questionId.toString() === q._id.toString());
      return { ...q.toObject(), answers: qAnswers };
    });

    res.status(200).json({ success: true, data: formatted });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
};

// @desc    Answer a question
// @route   POST /api/forum/answer
// @access  Private (Organizer)
exports.answerQuestion = async (req, res, next) => {
  try {
    const answer = await Answer.create({
      ...req.body,
      answeredBy: req.user.id
    });
    res.status(201).json({ success: true, data: answer });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
};
