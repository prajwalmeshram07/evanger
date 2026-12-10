const express = require('express');
const {
  getEventTransport,
  updateEventTransportConfig,
  createBus,
  updateBus,
  deleteBus,
  assignVolunteerToBus,
  unassignVolunteer,
  grantTrackingPermission,
  revokeTrackingPermission,
  startTracking,
  stopTracking,
  postBusLocation,
  getMyBusAssignments,
  getMyStudentTransport,
  getOrganizerTransportSummary,
} = require('../controllers/transport.controller');
const { protect, authorize } = require('../middleware/auth.middleware');

const router = express.Router();

// All transport routes require authenticated JWT
router.use(protect);

// Role-specific dashboards
router.get('/student/me', authorize('student'), getMyStudentTransport);
router.get('/volunteer/me', authorize('student'), getMyBusAssignments);
router.get('/organizer/summary', authorize('organizer', 'admin'), getOrganizerTransportSummary);

// Event transport details & config
router.get('/event/:eventId', getEventTransport);
router.put('/event/:eventId/config', authorize('organizer', 'admin'), updateEventTransportConfig);

// Bus CRUD
router.post('/event/:eventId/buses', authorize('organizer', 'admin'), createBus);
router.put('/buses/:busId', authorize('organizer', 'admin'), updateBus);
router.delete('/buses/:busId', authorize('organizer', 'admin'), deleteBus);

// Volunteer assignment & GPS permission control
router.post('/buses/:busId/assign-volunteer', authorize('organizer', 'admin'), assignVolunteerToBus);
router.delete('/assignments/:assignmentId', authorize('organizer', 'admin'), unassignVolunteer);
router.put('/permissions/:permissionId/grant', authorize('organizer', 'admin'), grantTrackingPermission);
router.put('/permissions/:permissionId/revoke', authorize('organizer', 'admin'), revokeTrackingPermission);

// Tracking lifecycle & GPS ingestion
router.post('/buses/:busId/start-tracking', startTracking);
router.post('/buses/:busId/stop-tracking', stopTracking);
router.post('/buses/:busId/location', postBusLocation);

module.exports = router;
