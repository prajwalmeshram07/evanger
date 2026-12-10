const FoundItem = require('../models/FoundItem');
const LostItem = require('../models/LostItem');
const Claim = require('../models/Claim');
const LostFoundAdmin = require('../models/LostFoundAdmin');

function getCutoffDate(range) {
  if (range === '30d') {
    return new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  }
  if (range === '90d') {
    return new Date(Date.now() - 90 * 24 * 60 * 60 * 1000);
  }
  return null;
}

function getLastNMonthsLabels(n = 6) {
  const months = [];
  const now = new Date();
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const label = d.toLocaleDateString('en-US', { month: 'short' });
    months.push({ key, label, year: d.getFullYear(), month: d.getMonth() + 1 });
  }
  return months;
}

async function computeLostFoundMetrics(range = 'all') {
  const cutoff = getCutoffDate(range);
  const dateFilter = cutoff ? { createdAt: { $gte: cutoff } } : {};

  const [
    totalFoundItems,
    availableItems,
    returnedItems,
    archivedItems,
    totalLostReports,
    matchedLostReports,
    pendingClaims,
    completedClaims,
    rejectedClaims,
    expiredClaims,
    totalClaims,
    lostReportsDocs,
    foundItemsDocs,
    completedClaimsDocs
  ] = await Promise.all([
    FoundItem.countDocuments(dateFilter),
    FoundItem.countDocuments({ ...dateFilter, status: 'AVAILABLE' }),
    FoundItem.countDocuments({ ...dateFilter, status: 'RETURNED' }),
    FoundItem.countDocuments({ ...dateFilter, status: 'ARCHIVED' }),
    LostItem.countDocuments(dateFilter),
    LostItem.countDocuments({ ...dateFilter, matchCount: { $gt: 0 } }),
    Claim.countDocuments({ ...dateFilter, status: 'CLAIM_PENDING' }),
    Claim.countDocuments({ ...dateFilter, status: 'COMPLETED' }),
    Claim.countDocuments({ ...dateFilter, status: 'REJECTED' }),
    Claim.countDocuments({ ...dateFilter, status: 'EXPIRED' }),
    Claim.countDocuments(dateFilter),
    LostItem.find(dateFilter)
      .select('category status matchCount eventId createdAt title')
      .populate('eventId', 'title')
      .lean(),
    FoundItem.find(dateFilter)
      .select('category status eventId createdAt foundDate title')
      .populate('eventId', 'title')
      .lean(),
    Claim.find({ ...dateFilter, status: 'COMPLETED', completedAt: { $ne: null } })
      .select('createdAt completedAt foundItemId')
      .lean()
  ]);

  const totalAIMatches = lostReportsDocs.reduce((acc, r) => acc + (r.matchCount || 0), 0);

  const recoveryRate =
    totalFoundItems > 0 ? Math.round((completedClaims / totalFoundItems) * 100) : 0;

  // Average recovery time in days
  let avgRecoveryDays = 0;
  if (completedClaimsDocs.length > 0) {
    const totalMs = completedClaimsDocs.reduce((sum, c) => {
      const diff = Math.max(0, new Date(c.completedAt) - new Date(c.createdAt));
      return sum + diff;
    }, 0);
    avgRecoveryDays = Number((totalMs / completedClaimsDocs.length / (1000 * 60 * 60 * 24)).toFixed(1));
  }

  // Monthly trends (Lost vs Found & Monthly Recoveries)
  const months = getLastNMonthsLabels(6);
  const monthBuckets = new Map(
    months.map((m) => [m.key, { month: m.label, lost: 0, found: 0, recoveries: 0 }])
  );

  for (const item of foundItemsDocs) {
    const d = new Date(item.createdAt);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    if (monthBuckets.has(key)) monthBuckets.get(key).found += 1;
  }

  for (const item of lostReportsDocs) {
    const d = new Date(item.createdAt);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    if (monthBuckets.has(key)) monthBuckets.get(key).lost += 1;
  }

  for (const c of completedClaimsDocs) {
    const d = new Date(c.completedAt || c.createdAt);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    if (monthBuckets.has(key)) monthBuckets.get(key).recoveries += 1;
  }

  const lostVsFoundTrends = Array.from(monthBuckets.values());
  const monthlyRecoveryTrends = lostVsFoundTrends.map(({ month, recoveries }) => ({
    month,
    recoveries
  }));

  // Categories breakdown (Found + Lost)
  const foundCategoryMap = {};
  for (const item of foundItemsDocs) {
    const cat = item.category || 'Others';
    foundCategoryMap[cat] = (foundCategoryMap[cat] || 0) + 1;
  }
  const foundByCategory = Object.entries(foundCategoryMap)
    .map(([name, count]) => ({
      name,
      count,
      percent: totalFoundItems > 0 ? Math.round((count / totalFoundItems) * 100) : 0
    }))
    .sort((a, b) => b.count - a.count);

  const lostCategoryMap = {};
  for (const item of lostReportsDocs) {
    const cat = item.category || 'Others';
    lostCategoryMap[cat] = (lostCategoryMap[cat] || 0) + 1;
  }
  const topLostCategories = Object.entries(lostCategoryMap)
    .map(([name, count]) => ({
      name,
      count,
      percent: totalLostReports > 0 ? Math.round((count / totalLostReports) * 100) : 0
    }))
    .sort((a, b) => b.count - a.count);

  // Claim Approval vs Rejection & Distribution
  const claimDistribution = [
    {
      name: 'Completed',
      value: completedClaims,
      percent: totalClaims > 0 ? Math.round((completedClaims / totalClaims) * 100) : 0
    },
    {
      name: 'Pending',
      value: pendingClaims,
      percent: totalClaims > 0 ? Math.round((pendingClaims / totalClaims) * 100) : 0
    },
    {
      name: 'Rejected',
      value: rejectedClaims,
      percent: totalClaims > 0 ? Math.round((rejectedClaims / totalClaims) * 100) : 0
    },
    {
      name: 'Expired',
      value: expiredClaims,
      percent: totalClaims > 0 ? Math.round((expiredClaims / totalClaims) * 100) : 0
    }
  ];

  // Event-wise statistics
  const eventMap = new Map();
  for (const f of foundItemsDocs) {
    const key = f.eventId ? String(f.eventId._id) : 'campus';
    const title = f.eventId ? f.eventId.title : 'General Campus';
    if (!eventMap.has(key)) eventMap.set(key, { eventId: key, eventName: title, found: 0, lost: 0, returned: 0 });
    const entry = eventMap.get(key);
    entry.found += 1;
    if (f.status === 'RETURNED') entry.returned += 1;
  }
  for (const l of lostReportsDocs) {
    const key = l.eventId ? String(l.eventId._id) : 'campus';
    const title = l.eventId ? l.eventId.title : 'General Campus';
    if (!eventMap.has(key)) eventMap.set(key, { eventId: key, eventName: title, found: 0, lost: 0, returned: 0 });
    eventMap.get(key).lost += 1;
  }
  const eventWiseStats = Array.from(eventMap.values()).sort(
    (a, b) => b.lost + b.found - (a.lost + a.found)
  );

  return {
    kpis: {
      totalFoundItems,
      totalLostReports,
      matchedLostReports,
      totalAIMatches,
      pendingClaims,
      successfulRecoveries: completedClaims,
      completedRecoveries: completedClaims,
      rejectedClaims,
      expiredClaims,
      availableItems,
      returnedItems,
      archivedItems,
      totalClaims,
      recoveryRate,
      avgRecoveryDays
    },
    lostVsFoundTrends,
    monthlyRecoveryTrends,
    claimDistribution,
    foundByCategory,
    topLostCategories,
    eventWiseStats
  };
}

// @desc    Lost & Found Admin Analytics
// @route   GET /api/lost-found/analytics
// @access  Private (LOST_FOUND_ADMIN)
exports.getLostFoundAnalytics = async (req, res) => {
  try {
    const range = req.query.range || 'all';
    const metrics = await computeLostFoundMetrics(range);

    const [pendingVerifications, recentClaims, recentFound] = await Promise.all([
      Claim.find({ status: 'CLAIM_PENDING' })
        .populate('claimantId', 'name email collegeId role')
        .populate('foundItemId', 'title category foundLocation imageUrls')
        .sort({ createdAt: -1 })
        .limit(8)
        .lean(),
      Claim.find()
        .populate('claimantId', 'name email')
        .populate('foundItemId', 'title category')
        .populate('reviewedBy', 'name')
        .sort({ updatedAt: -1 })
        .limit(8)
        .lean(),
      FoundItem.find()
        .select('title category foundLocation status createdAt')
        .sort({ createdAt: -1 })
        .limit(6)
        .lean()
    ]);

    res.status(200).json({
      success: true,
      data: {
        ...metrics,
        pendingVerifications,
        recentClaims,
        recentFound
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
};

// @desc    Main Admin Read-Only Lost & Found Analytics Overview
// @route   GET /api/admin/analytics/lost-found
// @access  Private (Main Admin only)
exports.getMainAdminLostFoundAnalytics = async (req, res) => {
  try {
    const range = req.query.range || 'all';
    const [metrics, totalAdmins, activeAdmins] = await Promise.all([
      computeLostFoundMetrics(range),
      LostFoundAdmin.countDocuments(),
      LostFoundAdmin.countDocuments({ isActive: true })
    ]);

    res.status(200).json({
      success: true,
      data: {
        ...metrics,
        adminSummary: {
          totalLostFoundAdmins: totalAdmins,
          activeLostFoundAdmins: activeAdmins
        }
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
};
