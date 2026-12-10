const User = require('../models/User');
const LostFoundAdmin = require('../models/LostFoundAdmin');

const DEFAULT_PERMISSIONS = {
  canUploadFoundItems: true,
  canManageLostReports: true,
  canVerifyClaims: true,
  canManageHandover: true,
  canViewAnalytics: true
};

// @desc    Create a Lost & Found Admin account
// @route   POST /api/lost-found-admin
// @access  Private (Main Admin only)
exports.createLostFoundAdmin = async (req, res) => {
  try {
    const { name, email, password, collegeId, department, permissions } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        error: 'Name, email, and password are required'
      });
    }

    if (String(password).length < 6) {
      return res.status(400).json({
        success: false,
        error: 'Password must be at least 6 characters'
      });
    }

    const existing = await User.findOne({ email: email.toLowerCase().trim() });
    if (existing) {
      return res.status(409).json({
        success: false,
        error: 'An account with this email already exists'
      });
    }

    const user = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password,
      collegeId: collegeId ? String(collegeId).trim() : undefined,
      department: department ? String(department).trim() : 'Lost & Found Department',
      role: 'LOST_FOUND_ADMIN',
      isActive: true
    });

    const lfAdmin = await LostFoundAdmin.create({
      userId: user._id,
      permissions: { ...DEFAULT_PERMISSIONS, ...(permissions || {}) },
      isActive: true,
      createdBy: req.user._id
    });

    const populated = await LostFoundAdmin.findById(lfAdmin._id)
      .populate('userId', 'name email role collegeId department isActive createdAt')
      .populate('createdBy', 'name email');

    res.status(201).json({
      success: true,
      data: populated
    });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
};

// @desc    Get all Lost & Found Admin accounts
// @route   GET /api/lost-found-admin
// @access  Private (Main Admin only)
exports.getLostFoundAdmins = async (req, res) => {
  try {
    const admins = await LostFoundAdmin.find()
      .populate('userId', 'name email role collegeId department isActive createdAt')
      .populate('createdBy', 'name email')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: admins.length,
      data: admins
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
};

// @desc    Update Lost & Found Admin (activate/deactivate, permissions, profile info)
// @route   PATCH /api/lost-found-admin/:id
// @access  Private (Main Admin only)
exports.updateLostFoundAdmin = async (req, res) => {
  try {
    const { isActive, permissions, name, department, collegeId } = req.body;

    const lfAdmin = await LostFoundAdmin.findById(req.params.id);
    if (!lfAdmin) {
      return res.status(404).json({ success: false, error: 'Lost & Found Admin not found' });
    }

    if (typeof isActive === 'boolean') {
      lfAdmin.isActive = isActive;
      await User.findByIdAndUpdate(lfAdmin.userId, { isActive });
    }

    if (permissions && typeof permissions === 'object') {
      lfAdmin.permissions = {
        ...lfAdmin.permissions.toObject(),
        ...permissions
      };
    }

    if (name || department || collegeId !== undefined) {
      const userUpdates = {};
      if (name) userUpdates.name = String(name).trim();
      if (department) userUpdates.department = String(department).trim();
      if (collegeId !== undefined) userUpdates.collegeId = String(collegeId).trim();
      await User.findByIdAndUpdate(lfAdmin.userId, userUpdates);
    }

    await lfAdmin.save();

    const populated = await LostFoundAdmin.findById(lfAdmin._id)
      .populate('userId', 'name email role collegeId department isActive createdAt')
      .populate('createdBy', 'name email');

    res.status(200).json({
      success: true,
      data: populated
    });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
};

// @desc    Delete Lost & Found Admin account
// @route   DELETE /api/lost-found-admin/:id
// @access  Private (Main Admin only)
exports.deleteLostFoundAdmin = async (req, res) => {
  try {
    const lfAdmin = await LostFoundAdmin.findById(req.params.id);
    if (!lfAdmin) {
      return res.status(404).json({ success: false, error: 'Lost & Found Admin not found' });
    }

    await User.findByIdAndDelete(lfAdmin.userId);
    await lfAdmin.deleteOne();

    res.status(200).json({
      success: true,
      data: {}
    });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
};
