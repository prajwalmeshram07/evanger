const cron = require('node-cron');
const Team = require('../models/Team');
const TeamMember = require('../models/TeamMember');
const TeamInvitation = require('../models/TeamInvitation');
const Event = require('../models/Event');
const { processWaitlistPromotion } = require('../utils/waitlist.service');
const { sendNotification } = require('../utils/notification.service');

// Run every minute
const initTeamExpiryCron = (io) => {
  cron.schedule('* * * * *', async () => {
    try {
      const now = new Date();
      
      // Find teams that are pending and have passed their approval deadline
      const expiredTeams = await Team.find({
        status: 'pending',
        approvalDeadline: { $lte: now }
      });

      if (expiredTeams.length === 0) return;

      for (const team of expiredTeams) {
        // Mark team as expired
        team.status = 'expired';
        await team.save();

        // Update members
        await TeamMember.updateMany(
          { teamId: team._id, approvalStatus: 'pending' },
          { $set: { approvalStatus: 'rejected' } }
        );

        // Update invitations
        await TeamInvitation.updateMany(
          { teamId: team._id, invitationStatus: 'pending' },
          { $set: { invitationStatus: 'expired' } }
        );

        // Release the seats
        const event = await Event.findById(team.eventId);
        if (event) {
          event.registeredCount = Math.max(0, event.registeredCount - team.teamSize);
          await event.save();

          // Notify the leader
          await sendNotification(io, {
            recipientId: team.leaderId,
            senderId: event.organizer,
            eventId: event._id,
            title: '❌ Team Registration Expired',
            message: `Your team "${team.teamName}" failed to get all approvals within 3 hours. Your registration has been cancelled.`,
            type: 'team_expired',
            priority: 'high'
          });

          // Notify approved members if they exist and have accounts
          const approvedMembers = await TeamMember.find({ teamId: team._id, approvalStatus: 'approved' });
          for (const member of approvedMembers) {
            if (member.userId && member.userId.toString() !== team.leaderId.toString()) {
              await sendNotification(io, {
                recipientId: member.userId,
                senderId: event.organizer,
                eventId: event._id,
                title: '❌ Team Registration Expired',
                message: `Team "${team.teamName}" failed to get all approvals. Your seat has been released.`,
                type: 'team_expired',
                priority: 'high'
              });
            }
          }

          // Trigger waitlist promotion for this event!
          await processWaitlistPromotion(event._id, io);
        }
      }

      console.log(`[Cron] Processed ${expiredTeams.length} expired teams.`);
    } catch (error) {
      console.error('[Cron] Error processing team expiry:', error);
    }
  });
};

module.exports = initTeamExpiryCron;
