const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  recipientId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  senderId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  eventId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Event'
  },
  title: {
    type: String,
    required: true
  },
  message: {
    type: String,
    required: true
  },
  type: {
    type: String,
    enum: [
      'registration_success',
      'registration_cancelled',
      'waitlist_joined',
      'waitlist_promoted',
      'event_reminder',
      'event_updated',
      'community_message',
      'volunteer_assigned',
      'volunteer_removed',
      'attendance_marked',
      'announcement',
      'certificate_ready',
      'bus_update',
      'question_answered',
      'task_assigned',
      'team_pending',
      'team_invitation',
      'team_confirmed',
      'team_expired',
      'lost_report_submitted',
      'lost_match_found',
      'claim_submitted',
      'claim_token_generated',
      'claim_expiring',
      'claim_approved',
      'claim_rejected',
      'item_handed_over',
      'system'
    ],
    required: true
  },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high'],
    default: 'medium'
  },
  actionUrl: {
    type: String
  },
  isRead: {
    type: Boolean,
    default: false
  }
}, { timestamps: true });

module.exports = mongoose.model('Notification', notificationSchema);
