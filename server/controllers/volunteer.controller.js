const EventVolunteer = require('../models/EventVolunteer');
const Event = require('../models/Event');
const User = require('../models/User');
const { sendNotification } = require('../utils/notification.service');
const VolunteerScanLog = require('../models/VolunteerScanLog');
const { syncCommunityMembers } = require('../utils/community.service');

// @desc    Assign a volunteer to an event
// @route   POST /api/volunteers/event/:eventId
// @access  Private (Organizer)
exports.assignVolunteer = async (req, res) => {
  try {
    const { userId, volunteerRole, teamName, permissions } = req.body;

    const event = await Event.findById(req.params.eventId);
    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found' });
    }

    if (event.organizer.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(401).json({ success: false, message: 'Not authorized' });
    }

    const student = await User.findById(userId);
    if (!student || student.role !== 'student') {
      return res.status(400).json({ success: false, message: 'Only students can be assigned as volunteers' });
    }

    // Check if already assigned
    const existingVolunteer = await EventVolunteer.findOne({ eventId: req.params.eventId, userId });
    if (existingVolunteer) {
      return res.status(400).json({ success: false, message: 'User is already a volunteer for this event' });
    }

    const volunteer = await EventVolunteer.create({
      eventId: req.params.eventId,
      userId,
      assignedBy: req.user.id,
      volunteerRole,
      teamName,
      permissions
    });

    await volunteer.populate('userId', 'name email collegeId department');

    // Immediately add assigned volunteer to this event's community chat
    try {
      await syncCommunityMembers(req.params.eventId, req.app.get('io'));
    } catch (commErr) {
      console.error('Failed to add volunteer to community:', commErr);
    }

    // Send Notification
    await sendNotification(req.app.get('io'), {
      recipientId: userId,
      senderId: req.user.id,
      eventId: req.params.eventId,
      title: '🎖 Volunteer Assignment',
      message: `You have been assigned as ${volunteerRole} for ${event.title}.`,
      type: 'volunteer_assigned',
      priority: 'high',
      actionUrl: `/volunteer/events/${event._id}`
    });

    res.status(201).json({ success: true, data: volunteer });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
};

// @desc    Get all volunteers for an event
// @route   GET /api/volunteers/event/:eventId
// @access  Private (Organizer / Volunteers themselves)
exports.getEventVolunteers = async (req, res) => {
  try {
    const event = await Event.findById(req.params.eventId);
    if (!event) return res.status(404).json({ success: false, message: 'Event not found' });

    // Authorization: Organizer or Admin or currently assigned volunteer
    let isAuthorized = false;
    if (event.organizer.toString() === req.user.id || req.user.role === 'admin') {
      isAuthorized = true;
    } else {
      const isVol = await EventVolunteer.findOne({ eventId: req.params.eventId, userId: req.user.id });
      if (isVol) isAuthorized = true;
    }

    if (!isAuthorized) {
      return res.status(401).json({ success: false, message: 'Not authorized' });
    }

    const volunteers = await EventVolunteer.find({ eventId: req.params.eventId })
      .populate('userId', 'name email collegeId department')
      .populate('assignedBy', 'name');

    res.status(200).json({ success: true, count: volunteers.length, data: volunteers });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
};

// @desc    Update volunteer details/permissions
// @route   PUT /api/volunteers/:id
// @access  Private (Organizer)
exports.updateVolunteer = async (req, res) => {
  try {
    let volunteer = await EventVolunteer.findById(req.params.id);
    if (!volunteer) {
      return res.status(404).json({ success: false, message: 'Volunteer record not found' });
    }

    const event = await Event.findById(volunteer.eventId);
    if (event.organizer.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(401).json({ success: false, message: 'Not authorized' });
    }

    volunteer = await EventVolunteer.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    }).populate('userId', 'name email collegeId department');

    res.status(200).json({ success: true, data: volunteer });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
};

// @desc    Remove volunteer
// @route   DELETE /api/volunteers/:id
// @access  Private (Organizer)
exports.removeVolunteer = async (req, res) => {
  try {
    const volunteer = await EventVolunteer.findById(req.params.id);
    if (!volunteer) {
      return res.status(404).json({ success: false, message: 'Volunteer record not found' });
    }

    const event = await Event.findById(volunteer.eventId);
    if (event.organizer.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(401).json({ success: false, message: 'Not authorized' });
    }

    await volunteer.deleteOne();

    // Sync community membership when volunteer is removed
    try {
      await syncCommunityMembers(event._id, req.app.get('io'));
    } catch (commErr) {
      console.error('Failed to sync community after volunteer removal:', commErr);
    }

    // Send Notification
    await sendNotification(req.app.get('io'), {
      recipientId: volunteer.userId,
      senderId: req.user.id,
      eventId: event._id,
      title: 'Volunteer Role Removed',
      message: `Your volunteer role has been removed from ${event.title}.`,
      type: 'volunteer_removed',
      priority: 'medium'
    });

    res.status(200).json({ success: true, data: {} });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
};

// @desc    Get scan logs for event
// @route   GET /api/volunteers/event/:eventId/scans
// @access  Private (Organizer)
exports.getVolunteerScans = async (req, res) => {
  try {
    const event = await Event.findById(req.params.eventId);
    if (!event) return res.status(404).json({ success: false, message: 'Event not found' });

    if (event.organizer.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(401).json({ success: false, message: 'Not authorized' });
    }

    const logs = await VolunteerScanLog.find({ eventId: req.params.eventId })
      .populate('volunteerId', 'name email')
      .populate('studentId', 'name email collegeId')
      .sort('-scanTime');

    res.status(200).json({ success: true, count: logs.length, data: logs });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
};

// @desc    Get events I am volunteering for
// @route   GET /api/volunteers/me
// @access  Private (Student)
exports.getMyVolunteeringEvents = async (req, res) => {
  try {
    const myAssignments = await EventVolunteer.find({ userId: req.user.id })
      .populate('eventId', 'title date venue bannerImage status category')
      .sort('-createdAt');

    res.status(200).json({ success: true, count: myAssignments.length, data: myAssignments });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
};
