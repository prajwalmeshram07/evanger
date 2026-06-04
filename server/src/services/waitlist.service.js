import Event from '../models/Event.js';
import mongoose from 'mongoose';
import Registration from '../models/Registration.js';
import ChatRoom from '../models/ChatRoom.js';
import User from '../models/User.js';
import Notification from '../models/Notification.js';
import Message from '../models/Message.js';
import { sendEmail } from '../utils/nodemailer.js';
import { emitEvent } from '../config/socket.js';
import crypto from 'crypto';

/**
 * Service to manage event waitlist queue promotions.
 */
class WaitlistService {
  /**
   * Adds a student to the waitlist queue for an event (O(1) operation).
   * @param {string} eventId 
   * @param {string} userId 
   */
  async enqueue(eventId, userId) {
    // Atomically push the user to the end of the waitlist queue
    const event = await Event.findByIdAndUpdate(
      eventId,
      { $addToSet: { waitlistUsers: userId } },
      { new: true }
    );

    // Notify student they are on the waitlist
    await Notification.create({
      recipient: userId,
      title: 'Waitlist Position Allocated',
      message: `You have joined the queue for: ${event.title}`,
      type: 'waitlist'
    });

    return event;
  }

  /**
   * Promotes the first student in the waitlist queue to a confirmed seat (O(1) dequeue operation).
   * @param {string} eventId 
   */
  async dequeueAndPromote(eventId) {
    // Find the event to check waitlist
    const event = await Event.findById(eventId);
    if (!event || event.waitlistUsers.length === 0) {
      return null;
    }

    // Atomic shift / dequeue the first student (FIFO)
    const promotedUserId = event.waitlistUsers.shift();
    event.registeredUsers.push(promotedUserId);
    await event.save();

    // Generate unique registrationId and ticketNumber
    const registrationId = new mongoose.Types.ObjectId();
    const ticketNumber = `EVG-${eventId.toString().slice(-4).toUpperCase()}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    const qrCode = JSON.stringify({
      registrationId,
      userId: promotedUserId,
      eventId,
      ticketNumber
    });

    // Create confirmation registration record
    const registration = await Registration.create({
      _id: registrationId,
      userId: promotedUserId,
      eventId,
      qrCode,
      attendanceMarked: false
    });

    const user = await User.findById(promotedUserId);
    if (user) {
      // 1. Add student to the event community chat room automatically
      const communityRoom = await ChatRoom.findOne({ eventId, type: 'event' });
      if (communityRoom) {
        await ChatRoom.findByIdAndUpdate(
          communityRoom._id,
          { $addToSet: { members: promotedUserId } }
        );

        // Post a system welcome message inside the group chat
        await Message.create({
          roomId: communityRoom._id,
          senderId: event.organizer, // Sent on behalf of the organizer/system
          text: `🎉 Welcome ${user.name} to the community chat! They have been promoted from the waitlist.`
        });
      }

      // 2. Generate Notification log
      await Notification.create({
        recipient: promotedUserId,
        title: 'Waitlist Promotion Success',
        message: `Great news! You have been promoted to a confirmed seat for: ${event.title}`,
        type: 'waitlist'
      });

      // 3. Send email transaction via nodemailer
      await sendEmail({
        to: user.email,
        subject: `Promoted from Waitlist: ${event.title}`,
        text: `Hi ${user.name},\n\nYou have been automatically promoted from the waitlist for "${event.title}". Your seat is now confirmed!\n\nAccess your ticket QR code on your dashboard.\n\nBest regards,\nCollege Event Team`,
        html: `<h3>Hi ${user.name},</h3><p>You have been automatically promoted from the waitlist for <b>${event.title}</b>. Your seat is now confirmed!</p><p>Check your dashboard to view your entry ticket QR code.</p>`
      });

      // Emit socket broadcast updates
      emitEvent('capacity_update', {
        eventId,
        registeredCount: event.registeredUsers.length,
        waitlistCount: event.waitlistUsers.length,
        capacity: event.capacity
      });

      // Re-trigger live chat messages refresh
      if (communityRoom) {
        emitEvent(`room_message_${communityRoom._id}`, {
          system: true,
          message: `${user.name} joined the chat.`
        });
      }
    }

    return promotedUserId;
  }
}

export default new WaitlistService();
