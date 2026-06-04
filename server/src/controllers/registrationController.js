import Registration from '../models/Registration.js';
import Event from '../models/Event.js';
import User from '../models/User.js';
import Notification from '../models/Notification.js';
import { emitEvent } from '../config/socket.js';

// @desc    Get current student's registrations
// @route   GET /api/registrations/my
// @access  Private
export const getMyRegistrations = async (req, res, next) => {
  try {
    const registrations = await Registration.find({ userId: req.user.id })
      .populate({
        path: 'eventId',
        populate: { path: 'organizer', select: 'name email' }
      })
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, count: registrations.length, registrations });
  } catch (error) {
    next(error);
  }
};

// @desc    Get registrations for a specific event
// @route   GET /api/registrations/event/:eventId
// @access  Private (Organizer, Admin)
export const getEventRegistrations = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.eventId);
    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found' });
    }

    // Check ownership
    if (event.organizer.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized to view registrations for this event' });
    }

    const registrations = await Registration.find({ eventId: req.params.eventId })
      .populate('userId', 'name email collegeId department year phone emergencyContact photo')
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, count: registrations.length, registrations });
  } catch (error) {
    next(error);
  }
};

// @desc    Check-in student using QR code token
// @route   POST /api/registrations/check-in
// @access  Private (Organizer, Admin)
export const markAttendanceCheckIn = async (req, res, next) => {
  try {
    const { qrCode } = req.body;
    if (!qrCode) {
      return res.status(400).json({ success: false, message: 'QR Code is required' });
    }

    // Populate all fields to display on the QR details popup
    const registration = await Registration.findOne({ qrCode })
      .populate('eventId', 'title organizer')
      .populate('userId', 'name email collegeId department year phone emergencyContact photo attendedEvents');

    if (!registration) {
      return res.status(404).json({ success: false, message: 'Invalid ticket or registration record' });
    }

    const event = registration.eventId;

    // Check ownership of the event
    if (event.organizer.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized to mark attendance for this event' });
    }

    if (registration.attendanceMarked) {
      return res.status(400).json({ 
        success: false, 
        message: 'Attendance already marked for this ticket',
        studentDetails: {
          name: registration.userId.name,
          photo: registration.userId.photo,
          collegeId: registration.userId.collegeId,
          department: registration.userId.department,
          year: registration.userId.year,
          email: registration.userId.email,
          phone: registration.userId.phone || 'N/A',
          emergencyContact: registration.userId.emergencyContact || 'N/A',
          registrationTime: registration.createdAt,
          attendanceStatus: 'Already Marked',
          specialNotes: 'Ticket scanned previously.'
        }
      });
    }

    // Mark attendance
    registration.attendanceMarked = true;
    await registration.save();

    // Add event to user's attendedEvents
    const user = await User.findById(registration.userId._id);
    if (user && !user.attendedEvents.includes(event._id)) {
      user.attendedEvents.push(event._id);
      await user.save();
    }

    // Create notification for the student
    await Notification.create({
      recipient: registration.userId._id,
      title: 'Attendance Swiped',
      message: `Your check-in is verified for: ${event.title}`,
      type: 'registration'
    });

    // Emit live scan event via socket.io
    emitEvent('attendance_marked', {
      registrationId: registration._id,
      eventId: event._id,
      userId: registration.userId._id,
      userName: registration.userId.name,
      attendanceMarked: true
    });

    res.status(200).json({ 
      success: true, 
      message: 'Attendance verified successfully!', 
      studentDetails: {
        name: registration.userId.name,
        photo: registration.userId.photo,
        collegeId: registration.userId.collegeId,
        department: registration.userId.department,
        year: registration.userId.year,
        email: registration.userId.email,
        phone: registration.userId.phone || 'N/A',
        emergencyContact: registration.userId.emergencyContact || 'N/A',
        registrationTime: registration.createdAt,
        attendanceStatus: 'Checked-In',
        specialNotes: 'Access granted. Welcome to the venue!'
      }
    });
  } catch (error) {
    next(error);
  }
};
