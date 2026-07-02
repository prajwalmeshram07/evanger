const express = require('express');
const {
  assignVolunteer,
  getEventVolunteers,
  updateVolunteer,
  removeVolunteer,
  getVolunteerScans,
  getMyVolunteeringEvents
} = require('../controllers/volunteer.controller');

const { protect } = require('../middleware/auth.middleware');

const router = express.Router();

router.use(protect);

router.get('/me', getMyVolunteeringEvents);

router.route('/event/:eventId')
  .get(getEventVolunteers)
  .post(assignVolunteer);

router.get('/event/:eventId/scans', getVolunteerScans);

router.route('/:id')
  .put(updateVolunteer)
  .delete(removeVolunteer);

module.exports = router;
