const Attendance = require('../models/Attendance');
const Registration = require('../models/Registration');
const Event = require('../models/Event');

const EventVolunteer = require('../models/EventVolunteer');
const VolunteerScanLog = require('../models/VolunteerScanLog');
const { sendNotification } = require('../utils/notification.service');

// @desc    Scan QR and Mark Attendance
// @route   POST /api/attendance/scan
// @access  Private (Organizer)
exports.scanTicket = async (req, res, next) => {
  try {
    const { qrData, eventId } = req.body;

    const event = await Event.findById(eventId);
    if (!event) return res.status(404).json({ success: false, message: 'Event not found' });

    let isAuthorized = false;
    if (event.organizer.toString() === req.user.id || req.user.role === 'admin') {
      isAuthorized = true;
    } else {
      const vol = await EventVolunteer.findOne({ eventId, userId: req.user.id });
      if (vol && vol.permissions.canScanQR) {
        isAuthorized = true;
      }
    }

    if (!isAuthorized) {
      return res.status(403).json({ success: false, message: 'Not authorized or missing QR scan permissions' });
    }

    let payload;
    try {
      payload = JSON.parse(qrData);
    } catch(e) {
      return res.status(400).json({ success: false, message: 'Invalid QR format' });
    }

    if (payload.eventId !== eventId) {
      return res.status(400).json({ success: false, message: 'Ticket is for a different event' });
    }

    const registration = await Registration.findById(payload.registrationId).populate('student', 'name email role');
    if (!registration) {
      return res.status(404).json({ success: false, message: 'Registration not found' });
    }
    if (registration.registrationStatus !== 'registered') {
      return res.status(400).json({ success: false, message: 'Registration is cancelled or invalid' });
    }

    // Check duplicate scan
    const existing = await Attendance.findOne({ registrationId: registration._id });
    if (existing) {
      return res.status(400).json({ 
        success: false, 
        message: 'Ticket Already Checked-In',
        scannedAt: existing.scannedAt
      });
    }

    const attendance = await Attendance.create({
      studentId: registration.student._id,
      eventId: eventId,
      registrationId: registration._id,
      scannedBy: req.user.id
    });

    // Check if the scanner is a volunteer, and log it
    const vol = await EventVolunteer.findOne({ eventId, userId: req.user.id });
    if (vol) {
      await VolunteerScanLog.create({
        eventId,
        volunteerId: req.user.id,
        studentId: registration.student._id,
        attendanceId: attendance._id
      });
    }

    // Generate Certificate!
    const certId = `CERT-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;
    const { generateCertificate } = require('../utils/pdfGenerator');
    const Certificate = require('../models/Certificate');
    
    try {
      const eventInfo = await Event.findById(eventId);
      
      const role = registration.participationType === 'team' ? (registration.isTeamLeader ? 'Team Leader' : 'Team Member') : null;
      const fileUrl = await generateCertificate(
        registration.student.name, 
        eventInfo.title, 
        certId, 
        eventInfo.certificateTemplate,
        registration.teamName,
        role,
        {
          date: eventInfo.date,
          venue: eventInfo.venue
        }
      );
      
      await Certificate.create({
        userId: registration.student._id,
        eventId: eventId,
        certificateId: certId,
        certificateUrl: fileUrl
      });
    } catch(err) {
      console.error('Failed to generate certificate', err);
    }

    // Emit live update
    const io = req.app.get('io');
    if (io) {
      const count = await Attendance.countDocuments({ eventId });
      io.to(eventId).emit('attendance_updated', { count });
    }

    // Send Attendance Notification
    const eventInfo = await Event.findById(eventId);
    await sendNotification(io, {
      recipientId: registration.student._id,
      senderId: eventInfo.organizer,
      eventId: eventId,
      title: '✅ Attendance Recorded',
      message: `Your attendance for ${eventInfo.title} has been successfully marked.`,
      type: 'attendance_marked',
      priority: 'high'
    });

    res.status(200).json({ success: true, data: { registration, attendance } });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
};

// @desc    Get live attendance count
// @route   GET /api/attendance/event/:eventId
// @access  Private (Organizer)
exports.getEventAttendance = async (req, res, next) => {
  try {
    const eventId = req.params.eventId;
    if (req.user.role === 'student') {
      const event = await Event.findById(eventId);
      if (!event || !event.volunteers.includes(req.user.id)) {
        return res.status(403).json({ success: false, message: 'Not authorized as a volunteer' });
      }
    }

    const count = await Attendance.countDocuments({ eventId });
    res.status(200).json({ success: true, count });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
};
