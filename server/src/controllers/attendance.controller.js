import Event from '../models/Event.js';
import Registration from '../models/Registration.js';
import Attendance from '../models/Attendance.js';
import qrValidationService from '../services/qrValidation.service.js';
import { emitEvent } from '../config/socket.js';
import logger from '../utils/logger.js';

// @desc    Scan and check-in attendee
// @route   POST /api/attendance/scan
// @access  Private (Organizer, Admin)
export const scanTicket = async (req, res, next) => {
  try {
    const { eventId, qrCode } = req.body;

    if (!eventId || !qrCode) {
      return res.status(400).json({ success: false, message: 'Please provide eventId and qrCode payload' });
    }

    // 1. Verify Event exists
    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found' });
    }

    // 2. Validate Event ownership
    if (event.organizer.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized. You are not the organizer of this event' });
    }

    // 3. Scan request rate limiting (1.5 seconds cooldown per organizer session)
    const lastAttempt = await Attendance.findOne({ scannedBy: req.user.id })
      .sort({ scannedAt: -1 });

    if (lastAttempt && (Date.now() - new Date(lastAttempt.scannedAt).getTime() < 1500)) {
      return res.status(429).json({ 
        success: false, 
        message: 'Scan request throttled. Please wait 1.5 seconds between scans.' 
      });
    }

    // 4. Run QR validation
    const validation = await qrValidationService.validateTicket(qrCode, eventId);

    // 5. Build and save the Audit Attendance log
    const attendanceRecord = await Attendance.create({
      registrationId: validation.registration ? validation.registration._id : null,
      userId: validation.registration && validation.registration.userId ? validation.registration.userId._id : null,
      eventId,
      scannedBy: req.user.id,
      ticketNumber: validation.ticketNumber || null,
      status: validation.status,
      rawPayload: qrCode,
      errorMessage: validation.success ? null : validation.message
    });

    // 6. Handle failure outcomes (invalid, mismatch, duplicate)
    if (!validation.success) {
      let studentDetails = null;
      if (validation.registration && validation.registration.userId) {
        const u = validation.registration.userId;
        studentDetails = {
          name: u.name,
          collegeId: u.collegeId,
          department: u.department,
          year: u.year,
          email: u.email,
          phone: u.phone,
          photo: u.photo,
          emergencyContact: u.emergencyContact,
          registrationTime: validation.registration.createdAt,
          attendanceStatus: validation.registration.attendanceMarked,
          eventName: event.title,
          ticketNumber: validation.ticketNumber || 'N/A'
        };
      }

      return res.status(400).json({
        success: false,
        status: validation.status,
        message: validation.message,
        checkedInAt: validation.checkedInAt || null,
        scannedBy: validation.scannedBy || null,
        studentDetails
      });
    }

    // 7. Successful Check-In
    const registration = validation.registration;
    registration.attendanceMarked = true;
    await registration.save();

    // 8. Calculate dynamic stats
    const totalRegistered = event.registeredUsers.length;
    const totalCheckedIn = await Registration.countDocuments({ eventId, attendanceMarked: true });
    const attendanceRate = totalRegistered > 0 ? (totalCheckedIn / totalRegistered) * 100 : 0;

    const u = registration.userId;
    const studentDetails = {
      name: u.name,
      collegeId: u.collegeId,
      department: u.department,
      year: u.year,
      email: u.email,
      phone: u.phone,
      photo: u.photo,
      emergencyContact: u.emergencyContact,
      registrationTime: registration.createdAt,
      attendanceStatus: true,
      eventName: event.title,
      ticketNumber: validation.ticketNumber
    };

    // 9. Emit real-time metrics broadcast via Socket.io
    emitEvent('attendance_update', {
      eventId,
      totalCheckedIn,
      totalRegistered,
      attendanceRate,
      lastScannedUser: {
        name: u.name,
        collegeId: u.collegeId,
        photo: u.photo,
        scannedAt: attendanceRecord.scannedAt
      }
    });

    // Also emit old attendance_marked event to refresh lists in other panels
    emitEvent('attendance_marked', {
      eventId,
      registrationId: registration._id,
      userId: u._id
    });

    logger.info(`Successful check-in: Event "${event.title}", Attendee "${u.name}" by Organizer "${req.user.name}"`);

    return res.status(200).json({
      success: true,
      status: 'success',
      message: 'Attendance marked successfully',
      studentDetails
    });

  } catch (error) {
    next(error);
  }
};

// @desc    Get real-time attendance stats
// @route   GET /api/attendance/stats/:eventId
// @access  Private (Organizer, Admin)
export const getAttendanceStats = async (req, res, next) => {
  try {
    const { eventId } = req.params;

    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found' });
    }

    // Validate ownership
    if (event.organizer.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized to view event stats' });
    }

    const totalRegistered = event.registeredUsers.length;
    const totalCheckedIn = await Registration.countDocuments({ eventId, attendanceMarked: true });
    const attendanceRate = totalRegistered > 0 ? (totalCheckedIn / totalRegistered) * 100 : 0;

    // Get checked in list
    const checkedInParticipants = await Registration.find({ eventId, attendanceMarked: true })
      .populate('userId', 'name collegeId department year photo')
      .sort({ updatedAt: -1 });

    const liveParticipantList = checkedInParticipants.map(reg => ({
      name: reg.userId.name,
      collegeId: reg.userId.collegeId,
      department: reg.userId.department,
      year: reg.userId.year,
      photo: reg.userId.photo,
      checkedInAt: reg.updatedAt
    }));

    return res.status(200).json({
      success: true,
      stats: {
        totalRegistered,
        totalCheckedIn,
        attendanceRate,
        liveParticipantList
      }
    });

  } catch (error) {
    next(error);
  }
};
