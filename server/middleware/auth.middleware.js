const jwt = require('jsonwebtoken');
const User = require('../models/User');
const LostFoundAdmin = require('../models/LostFoundAdmin');

// Protect routes
exports.protect = async (req, res, next) => {
  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    // Set token from Bearer token in header
    token = req.headers.authorization.split(' ')[1];
  }

  // Make sure token exists
  if (!token) {
    return res.status(401).json({ success: false, error: 'Not authorized to access this route' });
  }

  try {
    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secret123');

    req.user = await User.findById(decoded.id);
    if (!req.user) {
      return res.status(401).json({ success: false, error: 'Not authorized: user account not found' });
    }

    if (req.user.isActive === false) {
      return res.status(403).json({ success: false, error: 'Account is deactivated. Contact Main Admin.' });
    }

    if (req.user.role === 'LOST_FOUND_ADMIN') {
      const lfProfile = await LostFoundAdmin.findOne({ userId: req.user._id });
      if (!lfProfile || !lfProfile.isActive) {
        return res.status(403).json({ success: false, error: 'Lost & Found Admin account is deactivated.' });
      }
      req.lostFoundAdmin = lfProfile;
    }

    next();
  } catch (err) {
    return res.status(401).json({ success: false, error: 'Not authorized to access this route' });
  }
};

// Grant access to specific roles
exports.authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        error: `User role ${req.user.role} is not authorized to access this route`
      });
    }
    next();
  };
};

// Strict RBAC guard for Lost & Found Admin with optional permission key
exports.authorizeLostFoundAdmin = (permissionKey = null) => {
  return (req, res, next) => {
    if (!req.user || req.user.role !== 'LOST_FOUND_ADMIN') {
      return res.status(403).json({
        success: false,
        error: 'Only authorized Lost & Found Admins can access this resource'
      });
    }
    if (!req.lostFoundAdmin || !req.lostFoundAdmin.isActive) {
      return res.status(403).json({
        success: false,
        error: 'Lost & Found Admin profile is inactive'
      });
    }
    if (permissionKey && req.lostFoundAdmin.permissions?.[permissionKey] === false) {
      return res.status(403).json({
        success: false,
        error: `Missing Lost & Found permission: ${permissionKey}`
      });
    }
    next();
  };
};

// Allow LOST_FOUND_ADMIN (with upload permission) or Event Organizer to upload/manage their found items
exports.authorizeFoundItemUploader = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ success: false, error: 'Not authorized' });
  }
  if (req.user.role === 'LOST_FOUND_ADMIN') {
    if (!req.lostFoundAdmin || !req.lostFoundAdmin.isActive) {
      return res.status(403).json({
        success: false,
        error: 'Lost & Found Admin profile is inactive'
      });
    }
    if (req.lostFoundAdmin.permissions?.canUploadFoundItems === false) {
      return res.status(403).json({
        success: false,
        error: 'Missing Lost & Found permission: canUploadFoundItems'
      });
    }
    return next();
  }
  if (req.user.role === 'organizer') {
    return next();
  }
  return res.status(403).json({
    success: false,
    error: 'Only Lost & Found Admins or Event Organizers can upload and manage found items'
  });
};
