const Certificate = require('../models/Certificate');

// @desc    Get logged in user's certificates
// @route   GET /api/certificates/me
// @access  Private
exports.getMyCertificates = async (req, res, next) => {
  try {
    const certs = await Certificate.find({ userId: req.user.id })
      .populate('eventId', 'title date venue');
    res.status(200).json({ success: true, count: certs.length, data: certs });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
};
