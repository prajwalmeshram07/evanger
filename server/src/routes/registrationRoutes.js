import express from 'express';
import { 
  getMyRegistrations, 
  getEventRegistrations, 
  markAttendanceCheckIn 
} from '../controllers/registrationController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

router.get('/my', protect, getMyRegistrations);
router.get('/event/:eventId', protect, authorize('organizer', 'admin'), getEventRegistrations);
router.post('/check-in', protect, authorize('organizer', 'admin'), markAttendanceCheckIn);

export default router;
