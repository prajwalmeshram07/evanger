const express = require('express');
const {
  getInvitationDetails,
  approveTeamInvitation,
  getMyTeams,
  getEventTeams
} = require('../controllers/team.controller');

const { protect, authorize } = require('../middleware/auth.middleware');

const router = express.Router();

router.get('/invitation/:token', protect, getInvitationDetails);
router.post('/invitation/:token/approve', protect, approveTeamInvitation);
router.get('/my-teams', protect, authorize('student'), getMyTeams);
router.get('/event/:eventId', protect, authorize('admin', 'organizer', 'student'), getEventTeams);

module.exports = router;
