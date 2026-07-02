const express = require('express');
const {
  getMyRegistrations,
  getEventRegistrations,
  getTicket,
  cancelRegistration
} = require('../controllers/registration.controller');

const { protect, authorize } = require('../middleware/auth.middleware');

const router = express.Router();

router.get('/me', protect, authorize('student'), getMyRegistrations);
router.get('/event/:eventId', protect, authorize('organizer', 'admin', 'student'), getEventRegistrations);
router.get('/:id/ticket', protect, getTicket);
router.delete('/:id/cancel', protect, authorize('student'), cancelRegistration);

module.exports = router;
