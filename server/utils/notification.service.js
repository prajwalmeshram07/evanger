const Notification = require('../models/Notification');

exports.sendNotification = async (io, data) => {
  try {
    const notification = await Notification.create({
      recipientId: data.recipientId,
      senderId: data.senderId,
      eventId: data.eventId,
      title: data.title,
      message: data.message,
      type: data.type,
      priority: data.priority || 'medium',
      actionUrl: data.actionUrl
    });

    const populatedNotification = await Notification.findById(notification._id)
      .populate('senderId', 'name email role profilePic')
      .populate('eventId', 'title category');

    // Emit via Socket.io directly to the recipient's personal room
    if (io) {
      io.to(data.recipientId.toString()).emit('new_notification', populatedNotification);
    }

    return populatedNotification;
  } catch (error) {
    console.error('Failed to send notification:', error);
  }
};
