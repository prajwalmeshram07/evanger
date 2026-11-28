const Registration = require('../models/Registration');
const Event = require('../models/Event');
const Waitlist = require('../models/Waitlist');

// @desc    Get logged in student's registrations
// @route   GET /api/registrations/me
// @access  Private (Student)
exports.getMyRegistrations = async (req, res, next) => {
  try {
    const registrations = await Registration.find({ student: req.user.id })
      .populate('event')
      .sort('-createdAt');
    res.status(200).json({ success: true, count: registrations.length, data: registrations });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
};

// @desc    Get registrations for an event (Participant Management)
// @route   GET /api/registrations/event/:eventId
// @access  Private (Organizer/Admin)
exports.getEventRegistrations = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.eventId);
    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found' });
    }

    // Only organizer, admin, or volunteers
    let isAuthorized = false;
    if (event.organizer.toString() === req.user.id || req.user.role === 'admin') {
      isAuthorized = true;
    } else {
      const EventVolunteer = require('../models/EventVolunteer');
      const vol = await EventVolunteer.findOne({ eventId: req.params.eventId, userId: req.user.id });
      if (vol && vol.permissions.canViewParticipants) {
        isAuthorized = true;
      }
    }

    if (!isAuthorized) {
      return res.status(401).json({ success: false, message: 'Not authorized' });
    }

    const registrations = await Registration.find({ event: req.params.eventId })
      .populate('student', 'name email');
      
    const waitlists = await Waitlist.find({ eventId: req.params.eventId })
      .populate('userId', 'name email');

    const formattedWaitlists = waitlists.map(w => ({
      _id: w._id,
      student: w.userId,
      ticketNumber: `WL-POS-${w.position}`,
      participationType: w.participationType,
      teamName: w.teamName,
      registrationStatus: 'waitlisted',
      createdAt: w.createdAt
    }));

    const combined = [...registrations, ...formattedWaitlists];
      
    res.status(200).json({ success: true, count: combined.length, data: combined });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
};

// @desc    Get single registration/ticket
// @route   GET /api/registrations/:id/ticket
// @access  Private
exports.getTicket = async (req, res, next) => {
  try {
    const registration = await Registration.findById(req.params.id)
      .populate('event')
      .populate('student', 'name email');
      
    if (!registration) {
      return res.status(404).json({ success: false, message: 'Registration not found' });
    }

    // Must be owner or organizer/admin of event
    if (registration.student._id.toString() !== req.user.id && req.user.role !== 'admin' && registration.event.organizer.toString() !== req.user.id) {
        return res.status(401).json({ success: false, message: 'Not authorized' });
    }

    res.status(200).json({ success: true, data: registration });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
};

const { generateTicketQR } = require('../utils/qr.service');
const { sendTicketEmail } = require('../utils/email.service');
const { sendNotification } = require('../utils/notification.service');
const { syncCommunityMembers } = require('../utils/community.service');

// @desc    Cancel registration and auto-promote waitlist
// @route   DELETE /api/registrations/:id/cancel
// @access  Private (Student)
exports.cancelRegistration = async (req, res, next) => {
  try {
    const registration = await Registration.findById(req.params.id);
    if (!registration) {
      return res.status(404).json({ success: false, message: 'Registration not found' });
    }

    if (registration.student.toString() !== req.user.id) {
      return res.status(401).json({ success: false, message: 'Not authorized' });
    }

    const event = await Event.findById(registration.event);

    // Cancel the registration
    registration.registrationStatus = 'cancelled';
    await registration.save();

    event.registeredCount = Math.max(0, event.registeredCount - 1);
    await event.save();

    // Send Cancellation Notification
    await sendNotification(req.app.get('io'), {
      recipientId: req.user.id,
      senderId: event.organizer,
      eventId: event._id,
      title: '❌ Registration Cancelled',
      message: `Your registration for ${event.title} has been cancelled.`,
      type: 'registration_cancelled',
      priority: 'low'
    });

    // Trigger Auto-Promotion!
    const nextWaitlist = await Waitlist.findOne({ eventId: event._id }).sort('position');
    if (nextWaitlist) {
      // Create new registration for this waitlist student
      const ticketNumber = `EVT-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;
      const newReg = await Registration.create({
        event: event._id,
        student: nextWaitlist.userId,
        participationType: nextWaitlist.participationType,
        teamName: nextWaitlist.teamName,
        teamSize: nextWaitlist.teamSize,
        teamMembers: nextWaitlist.teamMembers,
        ticketNumber: ticketNumber
      });

      const qrCode = await generateTicketQR(newReg._id, event._id, nextWaitlist.userId, ticketNumber);
      newReg.qrCode = qrCode;
      await newReg.save();

      event.registeredCount += 1;
      await event.save();

      // Send Email to promoted student
      const promotedUser = await require('../models/User').findById(nextWaitlist.userId);
      if (promotedUser) {
        await sendTicketEmail({
          email: promotedUser.email,
          userName: promotedUser.name,
          eventName: event.title,
          date: event.date,
          venue: event.venue,
          ticketNumber: ticketNumber,
          qrCode: qrCode
        });

        // Send Promotion Notification
        await sendNotification(req.app.get('io'), {
          recipientId: nextWaitlist.userId,
          senderId: event.organizer,
          eventId: event._id,
          title: '🎉 Registration Confirmed',
          message: `A seat became available and you have been promoted from the waitlist for ${event.title}.`,
          type: 'waitlist_promoted',
          priority: 'high',
          actionUrl: '/my-registrations'
        });
      }

      // Remove from waitlist
      await Waitlist.findByIdAndDelete(nextWaitlist._id);
    }

    // Sync community members (remove cancelled user if not volunteer/organizer, add promoted user)
    try {
      await syncCommunityMembers(event._id, req.app.get('io'));
    } catch (commErr) {
      console.error('Failed to sync community on registration cancellation:', commErr);
    }

    res.status(200).json({ success: true, message: 'Registration cancelled successfully' });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
};
