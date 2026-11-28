const Team = require('../models/Team');
const TeamMember = require('../models/TeamMember');
const TeamInvitation = require('../models/TeamInvitation');
const Event = require('../models/Event');
const Registration = require('../models/Registration');
const User = require('../models/User');
const { generateTicketQR } = require('../utils/qr.service');
const { sendTicketEmail } = require('../utils/email.service');
const { sendNotification } = require('../utils/notification.service');

// @desc    Get details of an invitation by token
// @route   GET /api/teams/invitation/:token
// @access  Private (Teammate)
exports.getInvitationDetails = async (req, res, next) => {
  try {
    const invite = await TeamInvitation.findOne({ token: req.params.token });
    if (!invite) {
      return res.status(404).json({ success: false, message: 'Invalid or expired invitation token.' });
    }

    if (invite.invitationStatus !== 'pending') {
      return res.status(400).json({ success: false, message: `This invitation has already been ${invite.invitationStatus}.` });
    }

    // Verify it matches the logged-in user's email
    if (invite.email.toLowerCase() !== req.user.email.toLowerCase()) {
      return res.status(403).json({ success: false, message: 'This invitation is not for your email address.' });
    }

    const team = await Team.findById(invite.teamId)
      .populate('eventId', 'title category date venue')
      .populate('leaderId', 'name email');

    if (!team) {
      return res.status(404).json({ success: false, message: 'Team no longer exists.' });
    }

    if (team.status === 'expired') {
      return res.status(400).json({ success: false, message: 'The 3-hour approval window for this team has expired.' });
    }

    res.status(200).json({
      success: true,
      data: {
        teamName: team.teamName,
        teamSize: team.teamSize,
        leader: team.leaderId,
        event: team.eventId,
        approvalDeadline: team.approvalDeadline
      }
    });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
};

// @desc    Approve team invitation
// @route   POST /api/teams/invitation/:token/approve
// @access  Private (Teammate)
exports.approveTeamInvitation = async (req, res, next) => {
  try {
    const invite = await TeamInvitation.findOne({ token: req.params.token });
    if (!invite || invite.invitationStatus !== 'pending') {
      return res.status(400).json({ success: false, message: 'Invalid or already processed invitation.' });
    }

    if (invite.email.toLowerCase() !== req.user.email.toLowerCase()) {
      return res.status(403).json({ success: false, message: 'Not authorized for this invitation.' });
    }

    const team = await Team.findById(invite.teamId).populate('eventId');
    if (!team || team.status !== 'pending') {
      return res.status(400).json({ success: false, message: 'Team is no longer pending or has expired.' });
    }

    // 1. Mark invitation as accepted
    invite.invitationStatus = 'accepted';
    await invite.save();

    // 2. Mark member as approved
    const member = await TeamMember.findOne({ teamId: team._id, email: invite.email });
    member.approvalStatus = 'approved';
    member.approvedAt = new Date();
    member.userId = req.user.id;
    await member.save();

    // Notify Leader
    await sendNotification(req.app.get('io'), {
      recipientId: team.leaderId,
      senderId: req.user.id,
      eventId: team.eventId._id,
      title: '✅ Teammate Approved',
      message: `${req.user.name} has approved their invitation to join ${team.teamName}.`,
      type: 'teammate_approved',
      priority: 'normal'
    });

    // 3. Check if all members have approved!
    const pendingMembers = await TeamMember.countDocuments({ teamId: team._id, approvalStatus: 'pending' });

    if (pendingMembers === 0) {
      // FULL TEAM APPROVED!
      team.status = 'confirmed';
      await team.save();

      // Generate Tickets for everyone!
      const allMembers = await TeamMember.find({ teamId: team._id });
      
      for (const m of allMembers) {
        const ticketNumber = `EVT-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;
        
        const reg = await Registration.create({
          event: team.eventId._id,
          student: m.userId,
          participationType: 'team',
          teamId: team._id,
          teamName: team.teamName,
          isTeamLeader: m.role === 'leader',
          ticketNumber: ticketNumber
        });

        const qrCode = await generateTicketQR(reg._id, team.eventId._id, m.userId, ticketNumber);
        reg.qrCode = qrCode;
        await reg.save();

        m.ticketId = reg._id;
        await m.save();

        const user = await User.findById(m.userId);
        if (user) {
          await sendTicketEmail({
            email: user.email,
            userName: user.name,
            eventName: team.eventId.title,
            date: team.eventId.date,
            venue: team.eventId.venue,
            ticketNumber: ticketNumber,
            qrCode: qrCode
          });

          await sendNotification(req.app.get('io'), {
            recipientId: user._id,
            senderId: team.eventId.organizer,
            eventId: team.eventId._id,
            title: '🎉 Team Confirmed!',
            message: `All members have approved! Your team ${team.teamName} is confirmed for ${team.eventId.title}.`,
            type: 'team_confirmed',
            priority: 'high',
            actionUrl: '/my-registrations'
          });
        }
      }

      // Add all confirmed team participants to this event's community chat
      try {
        const { syncCommunityMembers } = require('../utils/community.service');
        await syncCommunityMembers(team.eventId._id, req.app.get('io'));
      } catch (commErr) {
        console.error('Failed to add team members to community:', commErr);
      }
    }

    res.status(200).json({ success: true, message: 'Invitation approved successfully.' });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
};

// @desc    Get team dashboard data for a student
// @route   GET /api/teams/my-teams
// @access  Private (Student)
exports.getMyTeams = async (req, res, next) => {
  try {
    // Find all team memberships for this user
    const memberships = await TeamMember.find({ userId: req.user.id })
      .populate({
        path: 'teamId',
        populate: { path: 'eventId', select: 'title category date bannerImage' }
      });

    const teamsData = await Promise.all(memberships.map(async (m) => {
      if (!m.teamId) return null;
      
      const members = await TeamMember.find({ teamId: m.teamId._id })
        .populate('userId', 'name profilePic')
        .select('role approvalStatus email userId');

      return {
        _id: m.teamId._id,
        teamName: m.teamId.teamName,
        teamSize: m.teamId.teamSize,
        status: m.teamId.status,
        approvalDeadline: m.teamId.approvalDeadline,
        event: m.teamId.eventId,
        members: members
      };
    }));

    // Filter out nulls (if any orphan memberships exist)
    const validTeams = teamsData.filter(t => t !== null);

    res.status(200).json({ success: true, data: validTeams });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
};

// @desc    Get all teams for an event
// @route   GET /api/teams/event/:eventId
// @access  Private (Organizer/Admin)
exports.getEventTeams = async (req, res, next) => {
  try {
    const eventId = req.params.eventId;
    const event = await Event.findById(eventId);
    
    if (!event) return res.status(404).json({ success: false, message: 'Event not found' });
    
    let isAuthorized = false;
    if (event.organizer.toString() === req.user.id || req.user.role === 'admin') {
      isAuthorized = true;
    } else {
      const EventVolunteer = require('../models/EventVolunteer');
      const vol = await EventVolunteer.findOne({ eventId: eventId, userId: req.user.id });
      if (vol && vol.permissions && vol.permissions.canViewParticipants) {
        isAuthorized = true;
      }
    }

    if (!isAuthorized) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    const teams = await Team.find({ eventId }).populate('leaderId', 'name email');
    
    // Fetch members for each team
    const teamsData = await Promise.all(teams.map(async (t) => {
      const members = await TeamMember.find({ teamId: t._id }).populate('userId', 'name email');
      return {
        _id: t._id,
        teamName: t.teamName,
        teamSize: t.teamSize,
        status: t.status,
        approvalDeadline: t.approvalDeadline,
        leader: t.leaderId,
        members: members
      };
    }));

    res.status(200).json({ success: true, data: teamsData });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
};
