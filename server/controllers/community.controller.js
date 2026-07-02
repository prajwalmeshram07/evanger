const Message = require('../models/Message');
const Event = require('../models/Event');
const Registration = require('../models/Registration');
const Waitlist = require('../models/Waitlist');

// Middleware helper or inline logic to verify access to event community
const verifyCommunityAccess = async (eventId, userId, role) => {
  if (role === 'admin') return true;

  const event = await Event.findById(eventId);
  if (!event) return false;

  // Organizer access
  if (event.organizer.toString() === userId.toString()) return true;

  const EventVolunteer = require('../models/EventVolunteer');
  const isVol = await EventVolunteer.findOne({ eventId, userId });
  if (isVol) return true; // Volunteer access

  // Student access - Must be registered or waitlisted
  if (role === 'student') {
    const isRegistered = await Registration.exists({ event: eventId, student: userId });
    if (isRegistered) return true;

    const isWaitlisted = await Waitlist.exists({ eventId: eventId, userId: userId });
    if (isWaitlisted) return true;
  }

  return false;
};

// @desc    Get messages for an event
// @route   GET /api/community/:eventId/messages
// @access  Private
exports.getMessages = async (req, res) => {
  try {
    const { eventId } = req.params;
    
    const hasAccess = await verifyCommunityAccess(eventId, req.user.id, req.user.role);
    if (!hasAccess) {
      return res.status(403).json({ success: false, message: 'Not authorized to access this community channel' });
    }

    const messages = await Message.find({ eventId })
      .populate('senderId', 'name role')
      .sort('createdAt');
      
    const event = await Event.findById(eventId);
    const EventVolunteer = require('../models/EventVolunteer');
    const volunteers = await EventVolunteer.find({ eventId });
    const volunteerIds = volunteers.map(v => v.userId.toString());

    const formattedMessages = messages.map(msg => {
      let role = msg.senderId.role;
      if (role === 'student' && volunteerIds.includes(msg.senderId._id.toString())) {
        role = 'volunteer';
      }
      return {
        _id: msg._id,
        text: msg.text,
        createdAt: msg.createdAt,
        senderId: {
          _id: msg.senderId._id,
          name: msg.senderId.name,
          role: role
        }
      };
    });

    res.status(200).json({ success: true, count: formattedMessages.length, data: formattedMessages });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
};

// @desc    Send a message to an event channel
// @route   POST /api/community/:eventId/messages
// @access  Private
exports.sendMessage = async (req, res) => {
  try {
    const { eventId } = req.params;
    const { text } = req.body;

    if (!text || text.trim() === '') {
      return res.status(400).json({ success: false, message: 'Message text cannot be empty' });
    }

    const hasAccess = await verifyCommunityAccess(eventId, req.user.id, req.user.role);
    if (!hasAccess) {
      return res.status(403).json({ success: false, message: 'Not authorized to send messages in this community channel' });
    }

    const message = await Message.create({
      eventId,
      senderId: req.user.id,
      text: text.trim()
    });

    // Populate sender info before returning
    await message.populate('senderId', 'name role');

    res.status(201).json({ success: true, data: message });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
};

// @desc    Get channels (Events) for the current user
// @route   GET /api/community/channels
// @access  Private
exports.getMyChannels = async (req, res) => {
  try {
    const userId = req.user.id;
    const role = req.user.role;
    let events = [];

    if (role === 'admin') {
      events = await Event.find().select('title category');
    } else if (role === 'organizer') {
      events = await Event.find({ organizer: userId }).select('title category');
    } else if (role === 'student') {
      // Find events where student is registered or waitlisted
      const registrations = await Registration.find({ student: userId }).select('event');
      const waitlists = await Waitlist.find({ userId: userId }).select('eventId');
      
      const eventIds = [
        ...registrations.map(r => r.event),
        ...waitlists.map(w => w.eventId)
      ];

      events = await Event.find({ _id: { $in: eventIds } }).select('title category');
    }

    res.status(200).json({ success: true, count: events.length, data: events });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
};
