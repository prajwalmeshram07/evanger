const express = require('express');
const {
  getLostFoundAIHealth,
  createFoundItem,
  getFoundItems,
  getFoundItemById,
  updateFoundItem,
  archiveFoundItem,
  createLostItem,
  getLostItems,
  getLostItemById,
  matchLostItem,
  createClaim,
  getMyClaims,
  getClaimById,
  getAllClaims,
  verifyClaimToken,
  approveClaimHandover,
  rejectClaim
} = require('../controllers/lostFound.controller');
const { getLostFoundAnalytics } = require('../controllers/lostFoundAnalytics.controller');
const {
  protect,
  authorize,
  authorizeLostFoundAdmin,
  authorizeFoundItemUploader
} = require('../middleware/auth.middleware');
const { uploadLostFoundImages } = require('../middleware/lostFoundUpload.middleware');
const { createRateLimiter } = require('../middleware/rateLimit.middleware');

const router = express.Router();

const uploadLimiter = createRateLimiter({ windowMs: 60 * 1000, max: 20, keyPrefix: 'lf_upload' });
const matchLimiter = createRateLimiter({ windowMs: 60 * 1000, max: 30, keyPrefix: 'lf_match' });
const claimLimiter = createRateLimiter({ windowMs: 60 * 1000, max: 15, keyPrefix: 'lf_claim' });
const verifyLimiter = createRateLimiter({ windowMs: 60 * 1000, max: 30, keyPrefix: 'lf_verify' });

function handleImageUpload(req, res, next) {
  uploadLostFoundImages.array('images', 5)(req, res, (err) => {
    if (err) {
      return res.status(400).json({ success: false, error: err.message });
    }
    next();
  });
}

// AI Service health
router.get(
  '/ai/health',
  protect,
  authorize('LOST_FOUND_ADMIN', 'student', 'volunteer', 'admin'),
  getLostFoundAIHealth
);

// FOUND ITEMS (LOST_FOUND_ADMIN & Event Organizers can create/manage; Students/Volunteers can only view active items)
router.post(
  '/found',
  protect,
  authorizeFoundItemUploader,
  uploadLimiter,
  handleImageUpload,
  createFoundItem
);
router.get(
  '/found',
  protect,
  authorize('LOST_FOUND_ADMIN', 'organizer', 'student', 'volunteer'),
  getFoundItems
);
router.get(
  '/found/:id',
  protect,
  authorize('LOST_FOUND_ADMIN', 'organizer', 'student', 'volunteer'),
  getFoundItemById
);
router.patch(
  '/found/:id',
  protect,
  authorizeFoundItemUploader,
  updateFoundItem
);
router.patch(
  '/found/:id/archive',
  protect,
  authorizeFoundItemUploader,
  archiveFoundItem
);

// LOST REPORTS (student & volunteer can submit; LF Admin can inspect all)
router.post(
  '/lost',
  protect,
  authorize('student', 'volunteer'),
  uploadLimiter,
  handleImageUpload,
  createLostItem
);
router.get(
  '/lost',
  protect,
  authorize('LOST_FOUND_ADMIN', 'student', 'volunteer'),
  getLostItems
);
router.get(
  '/lost/:id',
  protect,
  authorize('LOST_FOUND_ADMIN', 'student', 'volunteer'),
  getLostItemById
);

// AI MATCHING
router.post(
  '/matches/:lostItemId',
  protect,
  authorize('LOST_FOUND_ADMIN', 'student', 'volunteer'),
  matchLimiter,
  matchLostItem
);

// CLAIMS & TOKEN VERIFICATION
router.post(
  '/claims',
  protect,
  authorize('student', 'volunteer'),
  claimLimiter,
  createClaim
);
router.get(
  '/claims/my',
  protect,
  authorize('student', 'volunteer'),
  getMyClaims
);
router.get(
  '/claims',
  protect,
  authorizeLostFoundAdmin('canVerifyClaims'),
  getAllClaims
);
router.post(
  '/claims/verify-token',
  protect,
  authorizeLostFoundAdmin('canVerifyClaims'),
  verifyLimiter,
  verifyClaimToken
);
router.get(
  '/claims/:id',
  protect,
  authorize('LOST_FOUND_ADMIN', 'student', 'volunteer'),
  getClaimById
);
router.post(
  '/claims/:id/approve',
  protect,
  authorizeLostFoundAdmin('canManageHandover'),
  verifyLimiter,
  approveClaimHandover
);
router.post(
  '/claims/:id/reject',
  protect,
  authorizeLostFoundAdmin('canVerifyClaims'),
  verifyLimiter,
  rejectClaim
);

// LOST & FOUND ADMIN ANALYTICS
router.get(
  '/analytics',
  protect,
  authorizeLostFoundAdmin('canViewAnalytics'),
  getLostFoundAnalytics
);

module.exports = router;
