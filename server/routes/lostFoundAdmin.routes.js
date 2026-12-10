const express = require('express');
const {
  createLostFoundAdmin,
  getLostFoundAdmins,
  updateLostFoundAdmin,
  deleteLostFoundAdmin
} = require('../controllers/lostFoundAdmin.controller');
const { protect, authorize } = require('../middleware/auth.middleware');

const router = express.Router();

// Strictly Main Admin only
router.use(protect, authorize('admin'));

router.route('/')
  .post(createLostFoundAdmin)
  .get(getLostFoundAdmins);

router.route('/:id')
  .patch(updateLostFoundAdmin)
  .delete(deleteLostFoundAdmin);

module.exports = router;
