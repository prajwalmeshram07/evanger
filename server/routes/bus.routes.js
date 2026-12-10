const express = require('express');
const { updateBusLocation, getBusLocations } = require('../controllers/bus.controller');
const { protect, authorize } = require('../middleware/auth.middleware');

const router = express.Router();

router.post('/update-location', protect, authorize('organizer', 'admin'), updateBusLocation);
router.get('/:eventId', protect, getBusLocations);

module.exports = router;
