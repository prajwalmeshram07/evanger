const Community = require('../models/Community');
const Channel = require('../models/Channel');
const CommunityMessage = require('../models/CommunityMessage');
const Event = require('../models/Event');
const EventVolunteer = require('../models/EventVolunteer');
const Registration = require('../models/Registration');
const {
  getUserEventChatRole,
  ensureEventCommunity,
  syncCommunityMembers,
} = require('../utils/community.service');

// @desc    Get ONLY the events the current user is part of (Organizer, Volunteer, or Registered Participant)
// @route   GET /api/community/my-events
// @access  Private
exports.getMyChatEvents = async (req, res) => {
  try {
    const userId = req.user.id;

    const [organizedEvents, volunteerRecords, registrationRecords] = await Promise.all([
      Event.find({ organizer: userId }).select('title category date venue status organizer').lean(),
      EventVolunteer.find({ userId })
        .populate('eventId', 'title category date venue status organizer')
        .lean(),
      Registration.find({ student: userId, registrationStatus: 'registered' })
        .populate('event', 'title category date venue status organizer')
        .lean(),
    ]);

    const eventMap = new Map();

    // 1. Organized events
    for (const ev of organizedEvents) {
      if (!ev) continue;
      eventMap.set(String(ev._id), { ...ev, myCommunityRole: 'organizer' });
    }

    // 2. Volunteer events
    for (const vol of volunteerRecords) {
      const ev = vol.eventId;
      if (!ev) continue;
      const key = String(ev._id);
      if (!eventMap.has(key)) {
        eventMap.set(key, { ...ev, myCommunityRole: 'volunteer' });
      }
    }

    // 3. Registered participant events
    for (const reg of registrationRecords) {
      const ev = reg.event;
      if (!ev) continue;
      const key = String(ev._id);
      if (!eventMap.has(key)) {
        eventMap.set(key, { ...ev, myCommunityRole: 'participant' });
      }
    }

    const myEvents = Array.from(eventMap.values());

    // Ensure communities exist for these events
    await Promise.all(myEvents.map((ev) => ensureEventCommunity(ev._id)));

    res.status(200).json({ success: true, count: myEvents.length, data: myEvents });
  } catch (error) {
    res.status(500).json({ message: 'Error loading community events', error: error.message });
  }
};

// @desc    Get or auto-create community for an event (STRICT event membership required)
// @route   GET /api/community/event/:eventId
// @access  Private
exports.getEventCommunity = async (req, res) => {
  try {
    const { eventId } = req.params;
    const event = await Event.findById(eventId).select('_id title organizer').lean();
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    const userRoleInEvent = await getUserEventChatRole(eventId, req.user.id);
    if (!userRoleInEvent) {
      return res.status(403).json({
        message: 'Access denied: You are not an organizer, volunteer, or registered participant of this event.',
      });
    }

    const community = await syncCommunityMembers(eventId);

    res.status(200).json({
      ...community,
      myCommunityRole: userRoleInEvent,
    });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching community', error: error.message });
  }
};

// @desc    Get all channels in a community (STRICT event membership required)
// @route   GET /api/community/:communityId/channels
// @access  Private
exports.getCommunityChannels = async (req, res) => {
  try {
    const { communityId } = req.params;
    const community = await Community.findById(communityId).select('eventId').lean();
    if (!community) {
      return res.status(404).json({ message: 'Community not found' });
    }

    const userRoleInEvent = await getUserEventChatRole(community.eventId, req.user.id);
    if (!userRoleInEvent) {
      return res.status(403).json({
        message: 'Access denied: You cannot view channels for another event.',
      });
    }

    const channels = await Channel.find({ communityId }).sort({ category: 1, name: 1 });
    res.status(200).json(channels);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching channels', error: error.message });
  }
};

// @desc    Get messages for a specific channel (STRICT event membership required)
// @route   GET /api/community/channels/:channelId/messages
// @access  Private
exports.getChannelMessages = async (req, res) => {
  try {
    const { channelId } = req.params;
    const channel = await Channel.findById(channelId).select('communityId').lean();
    if (!channel) {
      return res.status(404).json({ message: 'Channel not found' });
    }

    const community = await Community.findById(channel.communityId).select('eventId members').lean();
    if (!community) {
      return res.status(404).json({ message: 'Community not found' });
    }

    const userRoleInEvent = await getUserEventChatRole(community.eventId, req.user.id);
    if (!userRoleInEvent) {
      return res.status(403).json({
        message: 'Access denied: You cannot view messages for another event.',
      });
    }

    const memberRoleMap = new Map(
      (community.members || []).map((m) => [String(m.userId), m.communityRole])
    );

    const messages = await CommunityMessage.find({ channelId })
      .populate('senderId', 'name profilePicture role')
      .sort({ createdAt: 1 })
      .lean();

    const enriched = messages.map((m) => {
      const sid = m.senderId?._id ? String(m.senderId._id) : String(m.senderId);
      return {
        ...m,
        senderCommunityRole: memberRoleMap.get(sid) || 'participant',
      };
    });

    res.status(200).json(enriched);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching messages', error: error.message });
  }
};

// @desc    Send & persist a message in a channel (STRICT event membership required)
// @route   POST /api/community/channels/:channelId/messages
// @access  Private
exports.postChannelMessage = async (req, res) => {
  try {
    const { channelId } = req.params;
    const { text } = req.body;

    if (!text || !text.trim()) {
      return res.status(400).json({ message: 'Message text is required' });
    }

    const channel = await Channel.findById(channelId).select('communityId').lean();
    if (!channel) {
      return res.status(404).json({ message: 'Channel not found' });
    }

    const community = await Community.findById(channel.communityId).select('eventId').lean();
    if (!community) {
      return res.status(404).json({ message: 'Community not found' });
    }

    const userRoleInEvent = await getUserEventChatRole(community.eventId, req.user.id);
    if (!userRoleInEvent) {
      return res.status(403).json({
        message: 'Access denied: You cannot send messages in another event.',
      });
    }

    const created = await CommunityMessage.create({
      channelId,
      senderId: req.user.id,
      text: text.trim(),
    });

    await created.populate('senderId', 'name profilePicture role');

    const payload = {
      ...created.toObject(),
      senderCommunityRole: userRoleInEvent,
    };

    const io = req.app.get('io');
    if (io) {
      io.to(String(channelId)).emit('receive_message', payload);
    }

    res.status(201).json(payload);
  } catch (error) {
    res.status(500).json({ message: 'Error sending message', error: error.message });
  }
};

// @desc    Create a new channel (ONLY the event's Organizer)
// @route   POST /api/community/:communityId/channels
// @access  Private
exports.createChannel = async (req, res) => {
  try {
    const { communityId } = req.params;
    const { name, type, category, isPrivate, allowedUsers } = req.body;

    const community = await Community.findById(communityId).select('eventId').lean();
    if (!community) {
      return res.status(404).json({ message: 'Community not found' });
    }

    const userRoleInEvent = await getUserEventChatRole(community.eventId, req.user.id);
    if (userRoleInEvent !== 'organizer') {
      return res.status(403).json({
        message: 'Only this event’s organizer can create channels in this community.',
      });
    }

    const newChannel = await Channel.create({
      communityId,
      name,
      type,
      category,
      isPrivate,
      allowedUsers,
    });

    res.status(201).json(newChannel);
  } catch (error) {
    res.status(500).json({ message: 'Error creating channel', error: error.message });
  }
};
