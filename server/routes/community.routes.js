const express = require('express');
const { getMessages, sendMessage, getMyChannels } = require('../controllers/community.controller');
const { protect } = require('../middleware/auth.middleware');

const router = express.Router();

router.use(protect); // All community routes require authentication

router.get('/channels', getMyChannels);
router.route('/:eventId/messages')
  .get(getMessages)
  .post(sendMessage);

module.exports = router;
