import express from 'express';
import { scanTicket, getAttendanceStats } from '../controllers/attendance.controller.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

router.post('/scan', protect, authorize('organizer', 'admin'), scanTicket);
router.get('/stats/:eventId', protect, authorize('organizer', 'admin'), getAttendanceStats);

export default router;
