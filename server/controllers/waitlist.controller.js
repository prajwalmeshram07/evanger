const Waitlist = require('../models/Waitlist');
const Event = require('../models/Event');
const Registration = require('../models/Registration');
const { sendNotification } = require('../utils/notification.service');

// @desc    Join waitlist
// @route   POST /api/waitlist/join
// @access  Private (Student)
exports.joinWaitlist = async (req, res, next) => {
  try {
    const { eventId, participationType, teamName, teamSize, teamMembers } = req.body;
    
    const event = await Event.findById(eventId);
    if (!event) return res.status(404).json({ success: false, message: 'Event not found' });

    // Ensure they aren't already registered
    const existingReg = await Registration.findOne({ event: eventId, student: req.user.id });
    if (existingReg) return res.status(400).json({ success: false, message: 'Already registered' });

    // Ensure they aren't already on waitlist
    const existingWait = await Waitlist.findOne({ eventId, userId: req.user.id });
    if (existingWait) return res.status(400).json({ success: false, message: 'Already on waitlist' });

    const currentCount = await Waitlist.countDocuments({ eventId });

    const waitlistEntry = await Waitlist.create({
      eventId,
      userId: req.user.id,
      participationType,
      teamName,
      teamSize,
      teamMembers,
      position: currentCount + 1
    });

    // Send Notification
    await sendNotification(req.app.get('io'), {
      recipientId: req.user.id,
      senderId: event.organizer,
      eventId: event._id,
      title: '📋 Added To Waitlist',
      message: `You are currently #${currentCount + 1} in the waitlist for ${event.title}.`,
      type: 'waitlist_joined',
      priority: 'medium',
      actionUrl: `/events/${event._id}/waitlist`
    });

    res.status(201).json({ success: true, data: waitlistEntry });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
};

// @desc    Get event waitlist
// @route   GET /api/waitlist/event/:eventId
// @access  Private (Organizer)
exports.getEventWaitlist = async (req, res, next) => {
  try {
    const list = await Waitlist.find({ eventId: req.params.eventId })
      .sort('position')
      .populate('userId', 'name email');
    res.status(200).json({ success: true, count: list.length, data: list });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
};

// @desc    Check waitlist status for student
// @route   GET /api/waitlist/me/:eventId
// @access  Private
exports.getMyWaitlistStatus = async (req, res, next) => {
  try {
    const entry = await Waitlist.findOne({ eventId: req.params.eventId, userId: req.user.id });
    res.status(200).json({ success: true, data: entry });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
};
