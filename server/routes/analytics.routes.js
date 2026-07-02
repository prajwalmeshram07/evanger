const express = require('express');
const { getAnalyticsOverview, getEventAnalytics } = require('../controllers/analytics.controller');
const { protect, authorize } = require('../middleware/auth.middleware');

const router = express.Router();

router.get('/overview', protect, authorize('organizer', 'admin'), getAnalyticsOverview);
router.get('/event/:id', protect, authorize('organizer', 'admin'), getEventAnalytics);

module.exports = router;
