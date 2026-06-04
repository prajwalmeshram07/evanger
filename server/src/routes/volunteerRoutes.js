import express from 'express';
import { 
  createVolunteerTeam, 
  getVolunteerTeams, 
  addVolunteers 
} from '../controllers/volunteers/volunteerController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

router.use(protect);

router.post('/teams', authorize('organizer', 'admin'), createVolunteerTeam);
router.get('/event/:eventId', getVolunteerTeams);
router.post('/teams/:id/members', addVolunteers);

export default router;
