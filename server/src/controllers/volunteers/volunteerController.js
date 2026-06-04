import VolunteerTeam from '../../models/VolunteerTeam.js';
import ChatRoom from '../../models/ChatRoom.js';
import User from '../../models/User.js';
import Event from '../../models/Event.js';
import Message from '../../models/Message.js';

// @desc    Create a new volunteer team
// @route   POST /api/volunteers/teams
// @access  Private (Organizer, Admin)
export const createVolunteerTeam = async (req, res, next) => {
  try {
    const { name, eventId, leaderId, volunteers } = req.body;

    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found' });
    }

    // Verify leader exists
    const leader = await User.findById(leaderId);
    if (!leader) {
      return res.status(404).json({ success: false, message: 'Leader user not found' });
    }

    // Combine members for the private chat room (organizer + leader + volunteers)
    const chatMembers = Array.from(new Set([
      req.user.id,
      leaderId,
      ...(volunteers || [])
    ]));

    // 1. Create Private chat room for the team
    const chatRoom = await ChatRoom.create({
      name: `${name} Chat`,
      type: 'volunteer',
      eventId,
      createdBy: req.user.id,
      members: chatMembers
    });

    // 2. Create the Volunteer Team
    const team = await VolunteerTeam.create({
      name,
      eventId,
      leader: leaderId,
      volunteers: volunteers || [],
      roomId: chatRoom._id
    });

    // Post a welcome system message
    await Message.create({
      roomId: chatRoom._id,
      senderId: req.user.id,
      text: `📢 Volunteer Team "${name}" private chat room is now active. Leader: ${leader.name}.`
    });

    res.status(201).json({ success: true, team });
  } catch (error) {
    next(error);
  }
};

// @desc    Get volunteer teams for an event
// @route   GET /api/volunteers/event/:eventId
// @access  Private
export const getVolunteerTeams = async (req, res, next) => {
  try {
    const teams = await VolunteerTeam.find({ eventId: req.params.eventId })
      .populate('leader', 'name email department')
      .populate('volunteers', 'name email department collegeId')
      .populate('roomId');

    res.status(200).json({ success: true, count: teams.length, teams });
  } catch (error) {
    next(error);
  }
};

// @desc    Add volunteers to an existing team
// @route   POST /api/volunteers/teams/:id/members
// @access  Private (Organizer, Admin, Team Leader)
export const addVolunteers = async (req, res, next) => {
  try {
    const { volunteers } = req.body; // Array of user IDs
    if (!volunteers || !Array.isArray(volunteers)) {
      return res.status(400).json({ success: false, message: 'Volunteers array is required' });
    }

    const team = await VolunteerTeam.findById(req.params.id);
    if (!team) {
      return res.status(404).json({ success: false, message: 'Volunteer team not found' });
    }

    // Verify permissions: Organizer, Admin, or the Leader
    if (
      req.user.role !== 'admin' &&
      team.leader.toString() !== req.user.id
    ) {
      // Check event ownership
      const event = await Event.findById(team.eventId);
      if (event.organizer.toString() !== req.user.id) {
        return res.status(403).json({ success: false, message: 'Not authorized to manage this team' });
      }
    }

    // Add to volunteers list atomically
    await VolunteerTeam.findByIdAndUpdate(
      req.params.id,
      { $addToSet: { volunteers: { $each: volunteers } } }
    );

    // Add to private chat members list atomically
    if (team.roomId) {
      await ChatRoom.findByIdAndUpdate(
        team.roomId,
        { $addToSet: { members: { $each: volunteers } } }
      );

      // Post notification welcome messages
      for (const userId of volunteers) {
        const u = await User.findById(userId);
        if (u) {
          await Message.create({
            roomId: team.roomId,
            senderId: req.user.id,
            text: `👋 ${u.name} was added to the volunteer team.`
          });
        }
      }
    }

    const updatedTeam = await VolunteerTeam.findById(req.params.id)
      .populate('leader', 'name email')
      .populate('volunteers', 'name email department');

    res.status(200).json({ success: true, team: updatedTeam });
  } catch (error) {
    next(error);
  }
};
