const Event = require('../models/Event');
const { syncCommunityMembers } = require('../utils/community.service');

// @desc    Get all events
// @route   GET /api/events
// @access  Public
exports.getEvents = async (req, res, next) => {
  try {
    let queryParams = { ...req.query };
    
    // Default to accepted if no status provided
    if (!queryParams.status && !queryParams.organizer) {
      queryParams.status = 'accepted';
      // removed queryParams.isRegistrationPublished = true;
    } else if (queryParams.status === 'all') {
      delete queryParams.status;
    }

    const events = await Event.find(queryParams).populate('organizer', 'name email');
    res.status(200).json({ success: true, count: events.length, data: events });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
};

// @desc    Get single event
// @route   GET /api/events/:id
// @access  Public
exports.getEvent = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id).populate('organizer', 'name email');
    if (!event) {
      return res.status(404).json({ success: false, error: 'Event not found' });
    }
    res.status(200).json({ success: true, data: event });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
};

// @desc    Create new event
// @route   POST /api/events
// @access  Private (Organizer, Admin)
exports.createEvent = async (req, res, next) => {
  try {
    // Add user to req.body
    req.body.organizer = req.user.id;
    
    if (req.files) {
      if (req.files['bannerImage']) {
        req.body.bannerImage = `/uploads/${req.files['bannerImage'][0].filename}`;
      }
      if (req.files['certificateTemplate']) {
        req.body.certificateTemplate = `/uploads/${req.files['certificateTemplate'][0].filename}`;
      }
    }

    const event = await Event.create(req.body);

    // Auto-create dedicated event community, default channels, and add organizer
    try {
      await syncCommunityMembers(event._id, req.app.get('io'));
    } catch (commErr) {
      console.error('Failed to auto-create event community:', commErr);
    }

    res.status(201).json({
      success: true,
      data: event
    });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
};

// @desc    Update event
// @route   PUT /api/events/:id
// @access  Private (Organizer, Admin)
exports.updateEvent = async (req, res, next) => {
  try {
    let event = await Event.findById(req.params.id);

    if (!event) {
      return res.status(404).json({ success: false, error: 'Event not found' });
    }

    // Make sure user is event organizer or admin
    if (event.organizer.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(401).json({ success: false, error: 'Not authorized to update this event' });
    }

    event = await Event.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    });

    res.status(200).json({ success: true, data: event });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
};

// @desc    Delete event
// @route   DELETE /api/events/:id
// @access  Private (Organizer, Admin)
exports.deleteEvent = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id);

    if (!event) {
      return res.status(404).json({ success: false, error: 'Event not found' });
    }

    // Make sure user is event organizer or admin
    if (event.organizer.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(401).json({ success: false, error: 'Not authorized to delete this event' });
    }

    await event.deleteOne();

    res.status(200).json({ success: true, data: {} });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
};

// @desc    Update event status (Admin only)
// @route   PATCH /api/events/:id/status
// @access  Private/Admin
exports.updateEventStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    
    if (!['pending', 'accepted', 'rejected'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status' });
    }

    const event = await Event.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    ).populate('organizer', 'name email');

    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found' });
    }

    res.status(200).json({
      success: true,
      data: event
    });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
};

const Registration = require('../models/Registration');
const { generateTicketQR } = require('../utils/qr.service');
const { sendTicketEmail } = require('../utils/email.service');
const { sendNotification } = require('../utils/notification.service');

// @desc    Publish event registration
// @route   PATCH /api/events/:id/publish
// @access  Private/Organizer
exports.publishEvent = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id);

    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found' });
    }

    if (event.organizer.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(401).json({ success: false, message: 'Not authorized' });
    }

    if (req.body.registrationFormConfig) {
      event.registrationFormConfig = req.body.registrationFormConfig;
    }

    event.isRegistrationPublished = true;
    await event.save();

    res.status(200).json({ success: true, data: event });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
};

// @desc    Register for event
// @route   POST /api/events/:id/register
// @access  Private/Student
exports.registerForEvent = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found' });
    }

    if (!event.isRegistrationPublished) {
      return res.status(400).json({ success: false, message: 'Registration not open yet' });
    }

    req.body.event = req.params.id;
    req.body.student = req.user.id;

    // Optional: check if already registered
    const existing = await Registration.findOne({ event: req.params.id, student: req.user.id, registrationStatus: 'registered' });
    if (existing) {
      return res.status(400).json({ success: false, message: 'You Are Already Registered' });
    }

    const seatsNeeded = req.body.participationType === 'team' ? req.body.teamSize : 1;

    // Capacity Check
    if (event.registeredCount + seatsNeeded > event.capacity) {
      return res.status(400).json({ success: false, message: 'Not enough seats available' });
    }

    if (req.body.participationType === 'solo') {
      // Generate unique ticket number
      const ticketNumber = `EVT-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;
      req.body.ticketNumber = ticketNumber;

      const registration = await Registration.create(req.body);

      // Generate QR Code
      const qrCode = await generateTicketQR(registration._id, event._id, req.user.id, ticketNumber);
      registration.qrCode = qrCode;
      await registration.save();

      // Increment registeredCount
      event.registeredCount += 1;
      await event.save();

      // Add registered participant to this event's community chat immediately
      try {
        await syncCommunityMembers(event._id, req.app.get('io'));
      } catch (commErr) {
        console.error('Failed to add participant to community:', commErr);
      }

      // Send Email
      await sendTicketEmail({
        email: req.user.email,
        userName: req.user.name,
        eventName: event.title,
        date: event.date,
        venue: event.venue,
        ticketNumber: ticketNumber,
        qrCode: qrCode
      });

      // Send Notification
      await sendNotification(req.app.get('io'), {
        recipientId: req.user.id,
        senderId: event.organizer,
        eventId: event._id,
        title: '✅ Registration Successful',
        message: `You have successfully registered for ${event.title}.`,
        type: 'registration_success',
        priority: 'high',
        actionUrl: '/my-registrations'
      });

      return res.status(201).json({ success: true, data: registration });
    } else {
      // TEAM REGISTRATION
      const Team = require('../models/Team');
      const TeamMember = require('../models/TeamMember');
      const TeamInvitation = require('../models/TeamInvitation');
      const User = require('../models/User');
      const crypto = require('crypto');

      const newTeam = await Team.create({
        eventId: event._id,
        teamName: req.body.teamName,
        teamSize: req.body.teamSize,
        leaderId: req.user.id,
        status: 'pending',
        approvalDeadline: new Date(Date.now() + 3 * 60 * 60 * 1000) // 3 hours
      });

      // Leader is approved
      await TeamMember.create({
        teamId: newTeam._id,
        userId: req.user.id,
        email: req.user.email,
        role: 'leader',
        approvalStatus: 'approved',
        approvedAt: new Date()
      });

      // Teammates are pending
      for (const email of req.body.teammateEmails) {
        await TeamMember.create({
          teamId: newTeam._id,
          email: email.toLowerCase(),
          role: 'member',
          approvalStatus: 'pending'
        });

        const token = crypto.randomBytes(20).toString('hex');
        await TeamInvitation.create({
          teamId: newTeam._id,
          email: email.toLowerCase(),
          token: token,
          expiresAt: newTeam.approvalDeadline
        });

        // Check if teammate is already a registered user on the platform
        const existingUser = await User.findOne({ email: email.toLowerCase() });
        if (existingUser) {
          await sendNotification(req.app.get('io'), {
            recipientId: existingUser._id,
            senderId: req.user.id,
            eventId: event._id,
            title: '🤝 Team Invitation',
            message: `You have been invited to join team ${req.body.teamName}. Please approve before the deadline.`,
            type: 'team_invitation',
            priority: 'high',
            actionUrl: `/teams/approve/${token}`
          });
        }
      }

      // Reserve seats
      event.registeredCount += req.body.teamSize;
      await event.save();

      // Notify Leader
      await sendNotification(req.app.get('io'), {
        recipientId: req.user.id,
        senderId: event.organizer,
        eventId: event._id,
        title: '⏳ Team Pending Approval',
        message: `Your team ${req.body.teamName} has 3 hours for all members to approve.`,
        type: 'team_pending',
        priority: 'high',
        actionUrl: '/participants'
      });

      return res.status(201).json({ success: true, data: newTeam });
    }
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
};

// @desc    Toggle Registration status
// @route   PUT /api/events/:id/toggle-registration
// @access  Private (Organizer/Admin)
exports.toggleRegistration = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ success: false, message: 'Event not found' });
    
    if (event.organizer.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(401).json({ success: false, message: 'Not authorized' });
    }

    event.isRegistrationClosed = !event.isRegistrationClosed;
    await event.save();
    
    res.status(200).json({ success: true, data: event });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
};

// @desc    End Event
// @route   PUT /api/events/:id/end
// @access  Private (Organizer/Admin)
exports.endEvent = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ success: false, message: 'Event not found' });
    
    if (event.organizer.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(401).json({ success: false, message: 'Not authorized' });
    }

    event.status = 'ended';
    event.isRegistrationClosed = true;
    await event.save();
    
    res.status(200).json({ success: true, data: event });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
};

// @desc    Add volunteer to event by email
// @route   POST /api/events/:id/volunteers
// @access  Private (Organizer/Admin)
exports.addVolunteer = async (req, res, next) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ success: false, message: 'Please provide an email address' });
    }

    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ success: false, message: 'Event not found' });
    
    if (event.organizer.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(401).json({ success: false, message: 'Not authorized' });
    }

    const User = require('../models/User');
    const student = await User.findOne({ email: email.toLowerCase() });
    
    if (!student) {
      return res.status(404).json({ success: false, message: 'No user found with this email address' });
    }

    if (student.role !== 'student') {
      return res.status(400).json({ success: false, message: 'Only students can be added as volunteers' });
    }

    if (event.volunteers.includes(student._id)) {
      return res.status(400).json({ success: false, message: 'User is already a volunteer for this event' });
    }

    event.volunteers.push(student._id);
    await event.save();
    
    res.status(200).json({ success: true, data: event, message: 'Volunteer added successfully' });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
};

// @desc    Get events student is volunteering for
// @route   GET /api/events/volunteering
// @access  Private (Student)
exports.getVolunteerEvents = async (req, res, next) => {
  try {
    const events = await Event.find({ volunteers: req.user.id })
      .select('title category date venue status');
    res.status(200).json({ success: true, count: events.length, data: events });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
};

