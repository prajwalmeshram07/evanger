const Event = require('../models/Event');
const Registration = require('../models/Registration');
const Attendance = require('../models/Attendance');

// @desc    Get Analytics Overview
// @route   GET /api/analytics/overview
// @access  Private (Organizer/Admin)
exports.getAnalyticsOverview = async (req, res, next) => {
  try {
    const events = await Event.find({ organizer: req.user.id });
    const eventIds = events.map(e => e._id);

    const totalEvents = events.length;
    let totalCapacity = 0;
    let totalRegistered = 0;

    events.forEach(e => {
      totalCapacity += e.capacity;
      totalRegistered += e.registeredCount || 0;
    });

    const totalAttendance = await Attendance.countDocuments({ eventId: { $in: eventIds } });

    const attendancePercentage = totalRegistered > 0 ? Math.round((totalAttendance / totalRegistered) * 100) : 0;

    // Most popular event
    const popularEvent = await Event.findOne({ organizer: req.user.id }).sort('-registeredCount');

    // Attendance Trends (mocking trend by event)
    const trends = events.map(e => ({
      _id: e._id,
      name: e.title.substring(0, 15) + '...',
      registrations: e.registeredCount || 0,
      capacity: e.capacity
    }));

    res.status(200).json({
      success: true,
      data: {
        totalEvents,
        totalCapacity,
        totalRegistered,
        totalAttendance,
        attendancePercentage,
        popularEvent: popularEvent ? popularEvent.title : 'N/A',
        trends
      }
    });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
};

// @desc    Get Detailed Analytics for a Specific Event
// @route   GET /api/analytics/event/:id
// @access  Private (Organizer/Admin)
exports.getEventAnalytics = async (req, res, next) => {
  try {
    const event = await Event.findOne({ _id: req.params.id, organizer: req.user.id });
    if (!event) return res.status(404).json({ success: false, message: 'Event not found' });

    // Get all attendance records for this event
    const attendanceRecords = await Attendance.find({ eventId: event._id })
      .populate('scannedBy', 'name')
      .populate({
        path: 'registrationId',
        populate: {
          path: 'student',
          select: 'name email'
        }
      });

    // Extract team data
    const teamsPresent = [];
    const solosPresent = [];

    attendanceRecords.forEach(record => {
      const reg = record.registrationId;
      if (!reg) return;

      if (reg.participationType === 'team') {
        teamsPresent.push({
          teamName: reg.teamName,
          teamSize: reg.teamSize,
          members: reg.teamMembers, // array of {name, rollNumber, branch}
          scannedAt: record.createdAt,
          scannedBy: record.scannedBy?.name
        });
      } else {
        solosPresent.push({
          studentName: reg.student?.name,
          email: reg.student?.email,
          scannedAt: record.createdAt,
          scannedBy: record.scannedBy?.name
        });
      }
    });

    // Calculate event-specific stats
    const totalRegistrations = await Registration.countDocuments({ event: event._id, registrationStatus: 'registered' });
    const totalCheckedIn = attendanceRecords.length;
    const capacity = event.capacity;
    const turnoutRate = totalRegistrations > 0 ? Math.round((totalCheckedIn / totalRegistrations) * 100) : 0;

    res.status(200).json({
      success: true,
      data: {
        eventTitle: event.title,
        status: event.status,
        capacity,
        totalRegistrations,
        totalCheckedIn,
        turnoutRate,
        teamsPresent,
        solosPresent
      }
    });

  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
};
