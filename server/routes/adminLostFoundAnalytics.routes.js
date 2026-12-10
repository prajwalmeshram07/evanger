const express = require('express');
const { getMainAdminLostFoundAnalytics } = require('../controllers/lostFoundAnalytics.controller');
const { protect, authorize } = require('../middleware/auth.middleware');

const router = express.Router();

// Read-only overview analytics for Main Admin
router.get('/lost-found', protect, authorize('admin'), getMainAdminLostFoundAnalytics);

module.exports = router;
