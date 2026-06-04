import User from '../models/User.js';
import Event from '../models/Event.js';
import Registration from '../models/Registration.js';

// @desc    Get dashboard analytics (Total users, events, registrations, department distribution, etc.)
// @route   GET /api/admin/analytics
// @access  Private (Admin)
export const getAnalytics = async (req, res, next) => {
  try {
    const totalUsers = await User.countDocuments();
    const studentsCount = await User.countDocuments({ role: 'student' });
    const organizersCount = await User.countDocuments({ role: 'organizer' });
    
    const totalEvents = await Event.countDocuments();
    const totalRegistrations = await Registration.countDocuments();
    const attendedCount = await Registration.countDocuments({ attendanceMarked: true });

    // Registrations per event
    const popularEvents = await Event.find()
      .select('title capacity registeredUsers waitlistUsers')
      .sort({ 'registeredUsers.length': -1 })
      .limit(5);

    // Department participation metrics
    const deptStats = await User.aggregate([
      { $group: { _id: '$department', count: { $sum: 1 } } }
    ]);

    res.status(200).json({
      success: true,
      data: {
        totalUsers,
        studentsCount,
        organizersCount,
        totalEvents,
        totalRegistrations,
        attendedCount,
        attendanceRate: totalRegistrations > 0 ? Math.round((attendedCount / totalRegistrations) * 100) : 0,
        popularEvents,
        deptStats
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update user role
// @route   PUT /api/admin/users/:id/role
// @access  Private (Admin)
export const updateUserRole = async (req, res, next) => {
  try {
    const { role } = req.body;
    if (!['student', 'organizer', 'admin'].includes(role)) {
      return res.status(400).json({ success: false, message: 'Invalid role' });
    }

    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    user.role = role;
    await user.save();

    res.status(200).json({ success: true, message: `User role updated to ${role}`, user });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all users list
// @route   GET /api/admin/users
// @access  Private (Admin)
export const getAllUsers = async (req, res, next) => {
  try {
    const users = await User.find().sort({ createdAt: -1 });
    res.status(200).json({ success: true, count: users.length, users });
  } catch (error) {
    next(error);
  }
};
