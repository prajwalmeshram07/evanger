const cron = require('node-cron');
const Claim = require('../models/Claim');
const FoundItem = require('../models/FoundItem');
const { sendNotification } = require('../utils/notification.service');

async function processClaimExpiries(io) {
  const now = new Date();
  const sixHoursFromNow = new Date(now.getTime() + 6 * 60 * 60 * 1000);

  try {
    // 1. Notify claimants whose tokens are approaching expiry (within 6 hours)
    const expiringSoon = await Claim.find({
      status: 'CLAIM_PENDING',
      tokenExpiry: { $gt: now, $lte: sixHoursFromNow },
      expiryNotifiedAt: null
    }).populate('foundItemId', 'title');

    for (const claim of expiringSoon) {
      await Claim.updateOne({ _id: claim._id, expiryNotifiedAt: null }, { $set: { expiryNotifiedAt: now } });
      await sendNotification(io, {
        recipientId: claim.claimantId,
        title: 'Claim Token Expiring Soon',
        message: `Your claim token for "${claim.foundItemId?.title || 'Found Item'}" expires on ${claim.tokenExpiry.toLocaleString()}. Please visit the Lost & Found desk soon.`,
        type: 'claim_expiring',
        priority: 'high',
        actionUrl: `/lost-found/claims/${claim._id}`
      });
    }

    // 2. Expire overdue pending claims atomically
    const expiredClaims = await Claim.find({
      status: 'CLAIM_PENDING',
      tokenExpiry: { $lte: now }
    });

    for (const claim of expiredClaims) {
      const updated = await Claim.findOneAndUpdate(
        { _id: claim._id, status: 'CLAIM_PENDING', tokenExpiry: { $lte: now } },
        {
          $set: { status: 'EXPIRED' },
          $unset: { tokenEncrypted: 1 },
          $push: {
            auditLogs: {
              action: 'CLAIM_EXPIRED',
              actorId: claim.claimantId,
              actorRole: 'system',
              note: 'Token expired automatically before handover verification',
              timestamp: now
            }
          }
        },
        { returnDocument: 'after' }
      );

      if (updated) {
        const remainingPending = await Claim.countDocuments({
          foundItemId: updated.foundItemId,
          status: 'CLAIM_PENDING'
        });
        if (remainingPending === 0) {
          await FoundItem.updateOne(
            { _id: updated.foundItemId, status: 'CLAIM_IN_PROGRESS' },
            { $set: { status: 'AVAILABLE' } }
          );
        }
      }
    }
  } catch (err) {
    console.error('Lost & Found expiry cron error:', err.message);
  }
}

module.exports = function initLostFoundExpiryCron(io) {
  // Run every 15 minutes
  cron.schedule('*/15 * * * *', () => {
    processClaimExpiries(io);
  });
};

module.exports.processClaimExpiries = processClaimExpiries;
