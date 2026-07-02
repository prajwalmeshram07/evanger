const express = require('express');
const { joinWaitlist, getEventWaitlist, getMyWaitlistStatus } = require('../controllers/waitlist.controller');
const { protect, authorize } = require('../middleware/auth.middleware');

const router = express.Router();

router.post('/join', protect, authorize('student'), joinWaitlist);
router.get('/event/:eventId', protect, authorize('organizer', 'admin'), getEventWaitlist);
router.get('/me/:eventId', protect, authorize('student'), getMyWaitlistStatus);

module.exports = router;
