import Event from '../models/Event.js';
import mongoose from 'mongoose';
import Registration from '../models/Registration.js';
import Notification from '../models/Notification.js';
import User from '../models/User.js';
import ChatRoom from '../models/ChatRoom.js';
import Message from '../models/Message.js';
import waitlistService from '../services/waitlist.service.js';
import { getRedisClient } from '../config/redis.js';
import { emitEvent } from '../config/socket.js';
import { sendEmail } from '../utils/nodemailer.js';
import crypto from 'crypto';

// @desc    Get all events
// @route   GET /api/events
// @access  Public
export const getEvents = async (req, res, next) => {
  try {
    const { status } = req.query;
    const query = {};
    if (status) {
      query.status = status;
    }
    
    const events = await Event.find(query).populate('organizer', 'name email');
    const eventsWithStats = await Promise.all(events.map(async (event) => {
      const checkedInCount = await Registration.countDocuments({ eventId: event._id, attendanceMarked: true });
      return {
        ...event.toObject(),
        checkedInCount
      };
    }));
    res.status(200).json({ success: true, count: eventsWithStats.length, events: eventsWithStats });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single event details
// @route   GET /api/events/:id
// @access  Public
export const getEventById = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id).populate('organizer', 'name email');
    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found' });
    }
    
    const checkedInCount = await Registration.countDocuments({ eventId: event._id, attendanceMarked: true });
    res.status(200).json({ 
      success: true, 
      event: {
        ...event.toObject(),
        checkedInCount
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create new event (with automatic Community Group Chat creation)
// @route   POST /api/events
// @access  Private (Organizer, Admin)
export const createEvent = async (req, res, next) => {
  try {
    const { title, description, date, location, capacity, qrEnabled } = req.body;
    
    // Create the Event
    const event = await Event.create({
      title,
      description,
      date,
      location,
      capacity,
      qrEnabled: qrEnabled !== undefined ? qrEnabled : true,
      organizer: req.user.id
    });

    // Create Event Community Group Chat automatically
    const chatRoom = await ChatRoom.create({
      name: `${title} Community`,
      type: 'event',
      eventId: event._id,
      createdBy: req.user.id,
      members: [req.user.id] // Organizer is the first member
    });

    // Post a welcome announcement in the room
    await Message.create({
      roomId: chatRoom._id,
      senderId: req.user.id,
      text: `👋 Welcome to the official Event Community Group Chat for "${title}". Announcements and peer updates will be shared here.`
    });

    res.status(201).json({ success: true, event });
  } catch (error) {
    next(error);
  }
};

// @desc    Update event
// @route   PUT /api/events/:id
// @access  Private (Organizer, Admin)
export const updateEvent = async (req, res, next) => {
  try {
    let event = await Event.findById(req.params.id);
    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found' });
    }

    // Check ownership
    if (event.organizer.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized to edit this event' });
    }

    event = await Event.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    });

    res.status(200).json({ success: true, event });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete event
// @route   DELETE /api/events/:id
// @access  Private (Organizer, Admin)
export const deleteEvent = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found' });
    }

    // Check ownership
    if (event.organizer.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized to delete this event' });
    }

    // Delete associated chats
    await ChatRoom.deleteMany({ eventId: event._id });
    await Message.deleteMany({ roomId: { $in: await ChatRoom.find({ eventId: event._id }).select('_id') } });
    await event.deleteOne();

    res.status(200).json({ success: true, message: 'Event removed successfully' });
  } catch (error) {
    next(error);
  }
};

// @desc    Register for event (Instant registration or queue-based waitlisting)
// @route   POST /api/events/:id/register
// @access  Private (Student)
export const registerForEvent = async (req, res, next) => {
  try {
    const eventId = req.params.id;
    const userId = req.user.id;

    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found' });
    }

    if (event.registeredUsers.includes(userId)) {
      return res.status(400).json({ success: false, message: 'You are already registered for this event' });
    }

    const registeredCount = event.registeredUsers.length;

    // Check capacity limit
    if (registeredCount >= event.capacity) {
      // 1. Join waitlist queue O(1)
      if (event.waitlistUsers.includes(userId)) {
        return res.status(400).json({ success: false, message: 'You are already on the waitlist' });
      }

      await waitlistService.enqueue(eventId, userId);

      return res.status(200).json({
        success: true,
        message: 'Event is full. Placed in waitlist queue.',
        waitlist: true
      });
    }

    // 2. Confirmed registration
    event.registeredUsers.push(userId);
    await event.save();

    const registrationId = new mongoose.Types.ObjectId();
    const ticketNumber = `EVG-${eventId.toString().slice(-4).toUpperCase()}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    const qrCode = JSON.stringify({
      registrationId,
      userId,
      eventId,
      ticketNumber
    });

    const registration = await Registration.create({
      _id: registrationId,
      userId,
      eventId,
      qrCode,
      attendanceMarked: false
    });

    // Automatically add student to the Event Community Chat Room
    const communityRoom = await ChatRoom.findOne({ eventId, type: 'event' });
    if (communityRoom) {
      await ChatRoom.findByIdAndUpdate(
        communityRoom._id,
        { $addToSet: { members: userId } }
      );
      
      // Welcome message in chat
      await Message.create({
        roomId: communityRoom._id,
        senderId: event.organizer,
        text: `👋 ${req.user.name} joined the event community group.`
      });
    }

    // Send confirmation email
    await sendEmail({
      to: req.user.email,
      subject: `Registration Confirmed: ${event.title}`,
      text: `Hi ${req.user.name},\n\nYour registration for "${event.title}" is confirmed!\n\nAccess your ticket QR code on your dashboard.`,
      html: `<h3>Hi ${req.user.name},</h3><p>Your registration for the event <b>${event.title}</b> is confirmed!</p>`
    });

    await Notification.create({
      recipient: userId,
      title: 'Registration Confirmed',
      message: `Your seat is booked for: ${event.title}`,
      type: 'registration'
    });

    emitEvent('capacity_update', { 
      eventId, 
      registeredCount: event.registeredUsers.length, 
      waitlistCount: event.waitlistUsers.length,
      capacity: event.capacity 
    });

    res.status(201).json({
      success: true,
      message: 'Registration completed successfully',
      registration
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Cancel event registration (with automatic waitlist dequeue)
// @route   POST /api/events/:id/cancel
// @access  Private (Student, Organizer, Admin)
export const cancelRegistration = async (req, res, next) => {
  try {
    const eventId = req.params.id;
    const userId = req.user.id;

    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found' });
    }

    // Waitlist removal
    if (event.waitlistUsers.includes(userId)) {
      event.waitlistUsers = event.waitlistUsers.filter(id => id.toString() !== userId.toString());
      await event.save();
      
      emitEvent('capacity_update', { 
        eventId, 
        registeredCount: event.registeredUsers.length, 
        waitlistCount: event.waitlistUsers.length,
        capacity: event.capacity 
      });

      return res.status(200).json({ success: true, message: 'Waitlist position cancelled successfully' });
    }

    if (!event.registeredUsers.includes(userId)) {
      return res.status(400).json({ success: false, message: 'You are not registered for this event' });
    }

    // Remove from registered list
    event.registeredUsers = event.registeredUsers.filter(id => id.toString() !== userId.toString());
    await Registration.findOneAndDelete({ userId, eventId });

    // Remove user from the community chat
    const communityRoom = await ChatRoom.findOne({ eventId, type: 'event' });
    if (communityRoom) {
      await ChatRoom.findByIdAndUpdate(
        communityRoom._id,
        { $pull: { members: userId } }
      );
    }

    await event.save();

    // Dequeue and promote the first waitlisted student (O(1))
    const promotedUserId = await waitlistService.dequeueAndPromote(eventId);
    let promotedName = null;
    if (promotedUserId) {
      const promotedUser = await User.findById(promotedUserId);
      if (promotedUser) promotedName = promotedUser.name;
    }

    emitEvent('capacity_update', { 
      eventId, 
      registeredCount: event.registeredUsers.length, 
      waitlistCount: event.waitlistUsers.length,
      capacity: event.capacity 
    });

    res.status(200).json({
      success: true,
      message: 'Registration cancelled successfully',
      promotedUser: promotedName
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get participants list for an event
// @route   GET /api/events/:id/participants
// @access  Private (Organizer, Admin)
export const getEventParticipants = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found' });
    }

    // Check ownership
    if (event.organizer.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized to view participant rosters' });
    }

    const registrations = await Registration.find({ eventId: req.params.id })
      .populate('userId', 'name email collegeId department year phone emergencyContact photo');

    res.status(200).json({ success: true, registrations });
  } catch (error) {
    next(error);
  }
};
