const express = require('express');
const { scanTicket, getEventAttendance } = require('../controllers/attendance.controller');
const { protect, authorize } = require('../middleware/auth.middleware');

const router = express.Router();

router.post('/scan', protect, authorize('organizer', 'admin', 'student'), scanTicket);
router.get('/event/:eventId', protect, authorize('organizer', 'admin', 'student'), getEventAttendance);

module.exports = router;
