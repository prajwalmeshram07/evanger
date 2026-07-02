const express = require('express');
const { askQuestion, getQuestions, answerQuestion } = require('../controllers/forum.controller');
const { protect, authorize } = require('../middleware/auth.middleware');

const router = express.Router();

router.post('/question', protect, authorize('student'), askQuestion);
router.post('/answer', protect, authorize('organizer', 'admin'), answerQuestion);
router.get('/questions/:eventId', getQuestions);

module.exports = router;
