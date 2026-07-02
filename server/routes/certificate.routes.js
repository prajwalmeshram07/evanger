const express = require('express');
const { getMyCertificates } = require('../controllers/certificate.controller');
const { protect, authorize } = require('../middleware/auth.middleware');

const router = express.Router();

router.get('/me', protect, authorize('student'), getMyCertificates);

module.exports = router;
