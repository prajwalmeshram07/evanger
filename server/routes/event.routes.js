const express = require('express');
const {
  getEvents,
  getEvent,
  createEvent,
  updateEvent,
  deleteEvent,
  updateEventStatus,
  publishEvent,
  registerForEvent,
  toggleRegistration,
  endEvent
} = require('../controllers/event.controller');

const { protect, authorize } = require('../middleware/auth.middleware');
const upload = require('../middleware/upload.middleware');

const router = express.Router();

router
  .route('/')
  .get(getEvents)
  .post(protect, authorize('organizer', 'admin'), upload.fields([{ name: 'bannerImage', maxCount: 1 }, { name: 'certificateTemplate', maxCount: 1 }]), createEvent);

router
  .route('/:id')
  .get(getEvent)
  .put(protect, authorize('organizer', 'admin'), updateEvent)
  .delete(protect, authorize('organizer', 'admin'), deleteEvent);

router.route('/:id/status').put(protect, authorize('admin'), updateEventStatus);
router.route('/:id/publish').put(protect, authorize('organizer', 'admin'), publishEvent);
router.route('/:id/register').post(protect, authorize('student'), registerForEvent);
router.route('/:id/toggle-registration').put(protect, authorize('organizer', 'admin'), toggleRegistration);
router.route('/:id/end').put(protect, authorize('organizer', 'admin'), endEvent);

module.exports = router;
