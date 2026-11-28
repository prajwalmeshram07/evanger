const Waitlist = require('../models/Waitlist');
const Registration = require('../models/Registration');
const Event = require('../models/Event');
const { generateTicketQR } = require('./qr.service');
const { sendTicketEmail } = require('./email.service');
const { sendNotification } = require('./notification.service');
const { syncCommunityMembers } = require('./community.service');

// Auto-Promote Waitlist Logic
// Checks if any waitlisted entry can be promoted based on available capacity
exports.processWaitlistPromotion = async (eventId, io) => {
  try {
    const event = await Event.findById(eventId);
    if (!event) return;

    let availableSeats = event.capacity - event.registeredCount;
    if (availableSeats <= 0) return;

    // Get all waitlist items sorted by queue position
    const waitlistQueue = await Waitlist.find({ eventId }).sort('position');

    for (const entry of waitlistQueue) {
      if (availableSeats <= 0) break;

      // If it's a team, check if we have enough seats for the whole team
      const seatsNeeded = entry.participationType === 'team' ? entry.teamSize : 1;

      if (seatsNeeded <= availableSeats) {
        // We can promote this entry!
        availableSeats -= seatsNeeded;
        event.registeredCount += seatsNeeded;

        if (entry.participationType === 'solo') {
          // Promote Solo directly to confirmed registration
          const ticketNumber = `EVT-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;
          const newReg = await Registration.create({
            event: event._id,
            student: entry.userId,
            participationType: 'solo',
            ticketNumber: ticketNumber
          });

          const qrCode = await generateTicketQR(newReg._id, event._id, entry.userId, ticketNumber);
          newReg.qrCode = qrCode;
          await newReg.save();

          // Notify Solo
          const promotedUser = await require('../models/User').findById(entry.userId);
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

            await sendNotification(io, {
              recipientId: entry.userId,
              senderId: event.organizer,
              eventId: event._id,
              title: '🎉 Registration Confirmed',
              message: `A seat became available and you have been promoted from the waitlist for ${event.title}.`,
              type: 'waitlist_promoted',
              priority: 'high',
              actionUrl: '/my-registrations'
            });
          }
        } else {
          // Promote Team -> Move them to 'pending' Team Registration state!
          const Team = require('../models/Team');
          const TeamMember = require('../models/TeamMember');
          const TeamInvitation = require('../models/TeamInvitation');
          const crypto = require('crypto');

          // Create the Team
          const newTeam = await Team.create({
            eventId: event._id,
            teamName: entry.teamName,
            teamSize: entry.teamSize,
            leaderId: entry.userId,
            status: 'pending',
            approvalDeadline: new Date(Date.now() + 3 * 60 * 60 * 1000) // 3 hours from now
          });

          // Leader is automatically approved
          await TeamMember.create({
            teamId: newTeam._id,
            userId: entry.userId,
            email: (await require('../models/User').findById(entry.userId)).email,
            role: 'leader',
            approvalStatus: 'approved',
            approvedAt: new Date()
          });

          // Create invites for teammates
          for (const email of entry.teamEmails) {
            await TeamMember.create({
              teamId: newTeam._id,
              email: email,
              role: 'member',
              approvalStatus: 'pending'
            });

            const token = crypto.randomBytes(20).toString('hex');
            await TeamInvitation.create({
              teamId: newTeam._id,
              email: email,
              token: token,
              expiresAt: newTeam.approvalDeadline
            });

            // Note: We should ideally send an email invitation here!
            // Waitlist promotion to team sends the same invite emails.
            // Simplified for now, real emails should be integrated.
          }
          
          // Notify Leader that their waitlisted team is now active and has 3 hours
          await sendNotification(io, {
            recipientId: entry.userId,
            senderId: event.organizer,
            eventId: event._id,
            title: '⏱️ Team Promoted from Waitlist',
            message: `Your team ${entry.teamName} has been promoted! Your members have 3 hours to approve.`,
            type: 'team_promoted',
            priority: 'high',
            actionUrl: '/participants' // redirect to dashboard
          });
        }

        // Remove from waitlist
        await Waitlist.findByIdAndDelete(entry._id);
      }
      // If seatsNeeded > availableSeats, we SKIP this entry and check the next one (Smart Waitlist)
    }

    await event.save();
    await syncCommunityMembers(eventId, io);
  } catch (error) {
    console.error('Waitlist promotion error:', error);
  }
};
