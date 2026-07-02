const express = require('express');
const { searchUserByEmail, searchStudents } = require('../controllers/user.controller');
const { protect, authorize } = require('../middleware/auth.middleware');

const router = express.Router();

router.get('/search', protect, authorize('organizer', 'admin', 'student'), searchUserByEmail);
router.get('/students/search', protect, authorize('organizer', 'admin', 'student'), searchStudents);

module.exports = router;
