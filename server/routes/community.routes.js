const express = require('express');
const router = express.Router();
const communityController = require('../controllers/community.controller');
const { protect } = require('../middleware/auth.middleware');

// Get only events where the logged-in user is Organizer, Volunteer, or Registered Participant
router.get('/my-events', protect, communityController.getMyChatEvents);

// Get or auto-create community for an event (only event members)
router.get('/event/:eventId', protect, communityController.getEventCommunity);

// Get all channels in a community (only event members)
router.get('/:communityId/channels', protect, communityController.getCommunityChannels);

// Get messages for a specific channel (only event members)
router.get('/channels/:channelId/messages', protect, communityController.getChannelMessages);

// Post a message to a specific channel (only event members)
router.post('/channels/:channelId/messages', protect, communityController.postChannelMessage);

// Create a new channel (only event's organizer)
router.post('/:communityId/channels', protect, communityController.createChannel);

module.exports = router;
