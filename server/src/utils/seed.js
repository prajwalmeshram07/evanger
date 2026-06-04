import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from '../models/User.js';
import Event from '../models/Event.js';

import Question from '../models/Question.js';
import Registration from '../models/Registration.js';
import Notification from '../models/Notification.js';
import ChatRoom from '../models/ChatRoom.js';
import Message from '../models/Message.js';
import VolunteerTeam from '../models/VolunteerTeam.js';

dotenv.config();

const seedData = async () => {
  try {
    console.log('Connecting to database...');
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Database connected successfully.');

    // Clear existing data
    await User.deleteMany();
    await Event.deleteMany();

    await Question.deleteMany();
    await Registration.deleteMany();
    await Notification.deleteMany();
    await ChatRoom.deleteMany();
    await Message.deleteMany();
    await VolunteerTeam.deleteMany();
    console.log('Cleared all collections.');

    // Create Users with profile photos, phone, emergency contact and years
    console.log('Creating user accounts with detailed metadata...');
    const users = await User.create([
      {
        name: 'Admin Controller',
        email: 'admin@evanger.edu',
        password: 'password123',
        role: 'admin',
        collegeId: 'ADM-001',
        department: 'Administration',
        year: 'N/A',
        phone: '+91 9000000001',
        emergencyContact: 'Campus Security: 100',
        photo: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150'
      },
      {
        name: 'Prof. Ramesh Sharma',
        email: 'organizer@evanger.edu',
        password: 'password123',
        role: 'organizer',
        collegeId: 'ORG-102',
        department: 'Computer Engineering',
        year: 'N/A',
        phone: '+91 9888877776',
        emergencyContact: 'CE Dept Office: Ext 204',
        photo: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150'
      },
      {
        name: 'Amit Patel',
        email: 'student@evanger.edu',
        password: 'password123',
        role: 'student',
        collegeId: 'STU-4521',
        department: 'Information Technology',
        year: '3rd Year',
        phone: '+91 9999988888',
        emergencyContact: 'Mother: +91 9999977777',
        photo: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150'
      },
      {
        name: 'Neha Gupta',
        email: 'student2@evanger.edu',
        password: 'password123',
        role: 'student',
        collegeId: 'STU-4830',
        department: 'Computer Engineering',
        year: '4th Year',
        phone: '+91 9777766666',
        emergencyContact: 'Father: +91 9777755555',
        photo: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150'
      }
    ]);

    const adminUser = users[0];
    const organizerUser = users[1];
    const studentUser1 = users[2];
    const studentUser2 = users[3];

    console.log('User accounts created successfully.');

    // Create Events
    console.log('Creating events...');
    const events = await Event.create([
      {
        title: 'Smart Campus Hackathon 2026',
        description: 'Collaborate with peers to build innovative software solutions solving campus sustainability and transport challenges. 24-hour hackathon with cash prizes up to INR 50,000.',
        date: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000), // 5 days from now
        location: 'Main Seminar Hall, CSE Dept',
        capacity: 2, // Small capacity to check waitlists
        organizer: organizerUser._id,
        status: 'upcoming'
      },
      {
        title: 'AI/ML Hands-on Workshop',
        description: 'Learn foundations of Deep Learning, neural networks, and model fine-tuning with hands-on labs using Python and PyTorch.',
        date: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000), // 10 days from now
        location: 'Advanced Computing Lab, CSE Building',
        capacity: 50,
        organizer: organizerUser._id,
        status: 'upcoming'
      },
      {
        title: 'Annual Cultural Fest - Evanger Night',
        description: 'The grand finale of our college cultural fest featuring live music bands, dance face-offs, and stand-up performances.',
        date: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000), // Tomorrow
        location: 'Open Air Theater (OAT)',
        capacity: 500,
        organizer: organizerUser._id,
        status: 'ongoing'
      }
    ]);

    const hackathonEvent = events[0];
    const aiWorkshopEvent = events[1];
    const culturalFestEvent = events[2];

    console.log('Events created successfully.');

    // Create Event Group Chats
    console.log('Creating Event Community Chats and seeding conversations...');
    const rooms = [];
    for (const evt of events) {
      const room = await ChatRoom.create({
        name: `${evt.title} Community`,
        type: 'event',
        eventId: evt._id,
        createdBy: organizerUser._id,
        members: [organizerUser._id, studentUser1._id, studentUser2._id] // Seed with default members
      });
      rooms.push(room);

      // Seed chat messages
      const m1 = await Message.create({
        roomId: room._id,
        senderId: organizerUser._id,
        text: `Welcome everyone to the official chat room for ${evt.title}! Feel free to discuss here.`
      });

      const m2 = await Message.create({
        roomId: room._id,
        senderId: studentUser1._id,
        text: 'Glad to be here. Will laptops be provided at the venue?',
        readBy: [organizerUser._id, studentUser1._id, studentUser2._id]
      });

      const m3 = await Message.create({
        roomId: room._id,
        senderId: organizerUser._id,
        text: 'Laptops must be brought by the participant. Power sockets will be provided at every desk.',
        isPinned: true,
        readBy: [studentUser1._id, studentUser2._id]
      });

      // Pin the third message
      room.pinnedMessage = m3._id;
      await room.save();
    }

    console.log('Event community group chats seeded.');

    // Create Volunteer Team & Chat
    console.log('Creating Volunteer Teams...');
    const vChat = await ChatRoom.create({
      name: 'Stage Operations Chat',
      type: 'volunteer',
      eventId: hackathonEvent._id,
      createdBy: organizerUser._id,
      members: [organizerUser._id, studentUser2._id] // Organizer + Volunteer Student 2
    });

    const vTeam = await VolunteerTeam.create({
      name: 'Stage Operations Team',
      eventId: hackathonEvent._id,
      leader: studentUser2._id, // Student 2 is leader
      volunteers: [studentUser2._id],
      roomId: vChat._id
    });

    await Message.create({
      roomId: vChat._id,
      senderId: organizerUser._id,
      text: 'Team set up. Neha (Student 2), please coordinate the mic testing in the seminar hall at 8:00 AM.'
    });

    console.log('Volunteer team and private chat initialized.');



    // Create Q&A Forum questions
    console.log('Creating Q&A forum entries...');
    await Question.create([
      {
        title: 'Is there a limit on team size for the Smart Campus Hackathon?',
        content: 'Can we participate individually, or is there a minimum requirement for team composition? Does everyone need to register separately?',
        askedBy: studentUser2._id,
        eventId: hackathonEvent._id,
        votes: 1,
        upvotedBy: [studentUser1._id],
        tags: ['Hackathon', 'Team Size', 'Rules'],
        answers: [
          {
            answeredBy: organizerUser._id,
            content: 'Teams must consist of 2 to 4 members. Each member must register separately for the event, and teams will be formed at the start of the event.'
          }
        ]
      }
    ]);

    // Seed registrations
    console.log('Seeding initial registrations...');
    // Amit Patel is registered to Hackathon (Slot 1)
    hackathonEvent.registeredUsers.push(studentUser1._id);
    await hackathonEvent.save();

    const amitRegId = new mongoose.Types.ObjectId();
    const amitTicketNo = `EVG-${hackathonEvent._id.toString().slice(-4).toUpperCase()}-SEED1`;
    const amitQrCode = JSON.stringify({
      registrationId: amitRegId,
      userId: studentUser1._id,
      eventId: hackathonEvent._id,
      ticketNumber: amitTicketNo
    });

    await Registration.create({
      _id: amitRegId,
      userId: studentUser1._id,
      eventId: hackathonEvent._id,
      qrCode: amitQrCode,
      attendanceMarked: false
    });

    console.log('Data Seeding completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error(`Error seeding database: ${error.message}`);
    process.exit(1);
  }
};

seedData();
