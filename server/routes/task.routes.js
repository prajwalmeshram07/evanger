const express = require('express');
const {
  createTask,
  getEventTasks,
  updateTaskStatus
} = require('../controllers/task.controller');

const { protect } = require('../middleware/auth.middleware');

const router = express.Router();

router.use(protect); // All task routes require authentication

router.route('/event/:eventId')
  .get(getEventTasks)
  .post(createTask);

router.route('/:id/status')
  .put(updateTaskStatus);

module.exports = router;
