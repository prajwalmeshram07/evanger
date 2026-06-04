import express from 'express';
import { 
  askQuestion, 
  getQuestions, 
  answerQuestion, 
  voteQuestion 
} from '../controllers/qaController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.route('/')
  .get(protect, getQuestions)
  .post(protect, askQuestion);

router.post('/:id/answers', protect, answerQuestion);
router.post('/:id/vote', protect, voteQuestion);

export default router;
