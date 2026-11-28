const Community = require('../models/Community');
const Channel = require('../models/Channel');
const Event = require('../models/Event');
const EventVolunteer = require('../models/EventVolunteer');
const Registration = require('../models/Registration');

const DEFAULT_CHANNELS = [
  {
    name: 'announcements',
    type: 'announcement',
    category: '📢 Announcements',
    permissions: { read: ['*'], write: ['Organizer', 'Faculty Coordinator'] },
  },
  {
    name: 'general',
    type: 'text',
    category: '💬 General Discussions',
    permissions: { read: ['*'], write: ['*'] },
  },
  {
    name: 'qna-forum',
    type: 'qna',
    category: '❓ Q&A Forum',
    permissions: { read: ['*'], write: ['*'] },
  },
  {
    name: 'resources',
    type: 'resource',
    category: '📁 Resources',
    permissions: { read: ['*'], write: ['Organizer', 'Faculty Coordinator'] },
  },
  {
    name: 'general-voice',
    type: 'voice',
    category: '🎤 Voice Rooms',
    permissions: { read: ['*'], write: ['*'] },
  },
];

/**
 * Determine a user's exact role inside a specific event's community.
 * Priority: organizer > volunteer > participant.
 * Returns null if the user has NO relation to this event.
 */
async function getUserEventChatRole(eventId, userId) {
  if (!eventId || !userId) return null;
  const event = await Event.findById(eventId).select('organizer').lean();
  if (!event) return null;

  if (String(event.organizer) === String(userId)) {
    return 'organizer';
  }

  const isVolunteer = await EventVolunteer.exists({ eventId, userId });
  if (isVolunteer) {
    return 'volunteer';
  }

  const isParticipant = await Registration.exists({
    event: eventId,
    student: userId,
    registrationStatus: 'registered',
  });
  if (isParticipant) {
    return 'participant';
  }

  return null;
}

/**
 * Ensure a Community and default channels exist for an event.
 */
async function ensureEventCommunity(eventId) {
  const event = await Event.findById(eventId);
  if (!event) return null;

  let community = await Community.findOne({ eventId });
  if (!community) {
    try {
      community = await Community.create({
        eventId,
        name: `${event.title} Community`,
        createdBy: event.organizer,
        members: event.organizer
          ? [{ userId: event.organizer, communityRole: 'organizer' }]
          : [],
      });
    } catch (err) {
      // Handle race condition if created concurrently
      if (err.code === 11000) {
        community = await Community.findOne({ eventId });
      } else {
        throw err;
      }
    }
  }

  const existingChannelCount = await Channel.countDocuments({ communityId: community._id });
  if (existingChannelCount === 0) {
    await Promise.all(
      DEFAULT_CHANNELS.map((ch) => Channel.create({ ...ch, communityId: community._id }))
    );
  }

  return community;
}

/**
 * Recompute & persist the authoritative member list for an event's community
 * from the event organizer, EventVolunteer records, and active Registrations.
 */
async function syncCommunityMembers(eventId, io = null) {
  const event = await Event.findById(eventId).select('title organizer').lean();
  if (!event) return null;

  const community = await ensureEventCommunity(eventId);
  if (!community) return null;

  const [volunteers, registrations] = await Promise.all([
    EventVolunteer.find({ eventId }).select('userId createdAt').lean(),
    Registration.find({ event: eventId, registrationStatus: 'registered' })
      .select('student createdAt')
      .lean(),
  ]);

  const roleMap = new Map();

  // 1. Organizer (highest precedence)
  if (event.organizer) {
    roleMap.set(String(event.organizer), {
      userId: event.organizer,
      communityRole: 'organizer',
      joinedAt: community.createdAt || new Date(),
    });
  }

  // 2. Volunteers (precedence over participant if student is both)
  for (const vol of volunteers) {
    if (!vol.userId) continue;
    const key = String(vol.userId);
    if (!roleMap.has(key)) {
      roleMap.set(key, {
        userId: vol.userId,
        communityRole: 'volunteer',
        joinedAt: vol.createdAt || new Date(),
      });
    }
  }

  // 3. Registered Participants
  for (const reg of registrations) {
    if (!reg.student) continue;
    const key = String(reg.student);
    if (!roleMap.has(key)) {
      roleMap.set(key, {
        userId: reg.student,
        communityRole: 'participant',
        joinedAt: reg.createdAt || new Date(),
      });
    }
  }

  community.members = Array.from(roleMap.values());
  await community.save();

  const populated = await Community.findById(community._id)
    .populate('members.userId', 'name email role')
    .lean();

  if (io && populated) {
    io.to(`community_${community._id}`).emit('community_members_updated', {
      communityId: String(community._id),
      eventId: String(eventId),
      members: populated.members || [],
    });
  }

  return populated;
}

module.exports = {
  getUserEventChatRole,
  ensureEventCommunity,
  syncCommunityMembers,
};
