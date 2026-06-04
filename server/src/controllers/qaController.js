import Question from '../models/Question.js';

// @desc    Ask a new question
// @route   POST /api/questions
// @access  Private
export const askQuestion = async (req, res, next) => {
  try {
    const { title, content, eventId, tags } = req.body;
    
    const question = await Question.create({
      title,
      content,
      eventId: eventId || null,
      askedBy: req.user.id,
      tags: tags || []
    });

    // Populate user info before returning
    const populated = await Question.findById(question._id).populate('askedBy', 'name department');

    res.status(201).json({ success: true, question: populated });
  } catch (error) {
    next(error);
  }
};

// @desc    Get questions (with search and filters)
// @route   GET /api/questions
// @access  Private
export const getQuestions = async (req, res, next) => {
  try {
    const { search, eventId, tag } = req.query;
    const query = {};

    if (eventId) {
      query.eventId = eventId;
    }
    if (tag) {
      query.tags = tag;
    }
    if (search) {
      query.$text = { $search: search };
    }

    const questions = await Question.find(query)
      .populate('askedBy', 'name department')
      .populate('answers.answeredBy', 'name role department')
      .sort(search ? { score: { $meta: 'textScore' } } : { createdAt: -1 });

    res.status(200).json({ success: true, count: questions.length, questions });
  } catch (error) {
    next(error);
  }
};

// @desc    Answer a question
// @route   POST /api/questions/:id/answers
// @access  Private
export const answerQuestion = async (req, res, next) => {
  try {
    const { content } = req.body;
    if (!content) {
      return res.status(400).json({ success: false, message: 'Answer content is required' });
    }

    const question = await Question.findById(req.params.id);
    if (!question) {
      return res.status(404).json({ success: false, message: 'Question not found' });
    }

    question.answers.push({
      answeredBy: req.user.id,
      content
    });

    await question.save();

    const updatedQuestion = await Question.findById(req.params.id)
      .populate('askedBy', 'name department')
      .populate('answers.answeredBy', 'name role department');

    res.status(201).json({ success: true, question: updatedQuestion });
  } catch (error) {
    next(error);
  }
};

// @desc    Toggle vote (upvote/remove upvote) on a question
// @route   POST /api/questions/:id/vote
// @access  Private
export const voteQuestion = async (req, res, next) => {
  try {
    const question = await Question.findById(req.params.id);
    if (!question) {
      return res.status(404).json({ success: false, message: 'Question not found' });
    }

    const userId = req.user.id;
    const upvoteIndex = question.upvotedBy.findIndex(id => id.toString() === userId.toString());

    if (upvoteIndex > -1) {
      // User already upvoted, so remove it
      question.upvotedBy.splice(upvoteIndex, 1);
      question.votes = Math.max(0, question.votes - 1);
    } else {
      // Add upvote
      question.upvotedBy.push(userId);
      question.votes += 1;
    }

    await question.save();

    res.status(200).json({ 
      success: true, 
      votes: question.votes, 
      upvotedBy: question.upvotedBy 
    });
  } catch (error) {
    next(error);
  }
};
