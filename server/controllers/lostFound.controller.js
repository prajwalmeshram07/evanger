const FoundItem = require('../models/FoundItem');
const LostItem = require('../models/LostItem');
const Claim = require('../models/Claim');
const Event = require('../models/Event');
const EventVolunteer = require('../models/EventVolunteer');
const LostFoundAdmin = require('../models/LostFoundAdmin');
const {
  validateUploadedImages,
  cleanupUploadedFiles
} = require('../middleware/lostFoundUpload.middleware');
const {
  generateEmbeddingForImageUrls,
  rankFoundCandidates,
  getAIHealth,
  DEFAULT_WEIGHTS
} = require('../utils/lostFoundAI.service');
const {
  generateClaimToken,
  hashClaimToken,
  encryptClaimToken,
  decryptClaimToken,
  maskClaimToken,
  generateClaimQRCode
} = require('../utils/lostFoundToken.service');
const { sendNotification } = require('../utils/notification.service');

const CLAIM_TOKEN_TTL_HOURS = Number(process.env.CLAIM_TOKEN_TTL_HOURS || 48);

function sanitizeFoundItemForPublic(doc) {
  const obj = doc.toObject ? doc.toObject() : { ...doc };
  delete obj.embedding;
  delete obj.privateDetails;
  // Do not expose internal storage shelf/room details until claim verification
  delete obj.storageLocation;
  return obj;
}

function sanitizeFoundItemForAdmin(doc) {
  const obj = doc.toObject ? doc.toObject() : { ...doc };
  delete obj.embedding;
  return obj;
}

function sanitizeLostItem(doc) {
  const obj = doc.toObject ? doc.toObject() : { ...doc };
  delete obj.embedding;
  return obj;
}

async function resolveReporterRole(user, requestedContext) {
  if (user.role === 'volunteer') return 'volunteer';
  if (requestedContext === 'volunteer') {
    const assignment = await EventVolunteer.findOne({ userId: user._id }).lean();
    if (assignment) return 'volunteer';
  }
  return 'student';
}

async function notifyActiveLostFoundAdmins(io, payload) {
  try {
    const activeAdmins = await LostFoundAdmin.find({ isActive: true }).select('userId').lean();
    await Promise.all(
      activeAdmins.map((admin) =>
        sendNotification(io, {
          ...payload,
          recipientId: admin.userId
        })
      )
    );
  } catch (err) {
    console.error('Failed to notify Lost & Found Admins:', err.message);
  }
}

// @desc    Health check for local OpenCLIP service & ranking weights
// @route   GET /api/lost-found/ai/health
// @access  Private
exports.getLostFoundAIHealth = async (req, res) => {
  const health = await getAIHealth();
  res.status(200).json({
    success: true,
    data: {
      ...health,
      configuredWeights: DEFAULT_WEIGHTS
    }
  });
};

// ============================================================================
// FOUND ITEMS (LOST_FOUND_ADMIN creates/manages; Students/Volunteers view public)
// ============================================================================

// @desc    Upload and publish a found item
// @route   POST /api/lost-found/found
// @access  Private (LOST_FOUND_ADMIN)
exports.createFoundItem = async (req, res) => {
  const files = req.files || [];
  try {
    const validation = validateUploadedImages(files);
    if (!validation.valid) {
      return res.status(400).json({ success: false, error: validation.error });
    }

    const {
      title,
      description,
      category,
      color,
      brand,
      foundDate,
      foundLocation,
      eventId,
      storageLocation,
      privateDetails
    } = req.body;

    if (!title || !description || !category || !color || !storageLocation) {
      cleanupUploadedFiles(files);
      return res.status(400).json({
        success: false,
        error: 'Please fill in all required found item fields'
      });
    }

    let validEventId = null;
    if (eventId) {
      const ev = await Event.findById(eventId).select('_id');
      if (!ev) {
        cleanupUploadedFiles(files);
        return res.status(404).json({ success: false, error: 'Associated event not found' });
      }
      validEventId = ev._id;
    }

    const imageUrls = files.map((f) => `/uploads/lost-found/${f.filename}`);

    // Generate normalized local OpenCLIP ViT-B/32 embedding once and persist in MongoDB
    let embedding;
    try {
      embedding = await generateEmbeddingForImageUrls(imageUrls);
    } catch (aiErr) {
      cleanupUploadedFiles(files);
      return res.status(503).json({
        success: false,
        error: `Local AI embedding failed: ${aiErr.message}. Ensure local OpenCLIP service is running.`
      });
    }

    const foundItem = await FoundItem.create({
      uploadedBy: req.user._id,
      title: title.trim(),
      description: description.trim(),
      category,
      color: color.trim(),
      brand: brand ? brand.trim() : '',
      imageUrls,
      embedding,
      foundDate: foundDate || new Date(),
      foundLocation: foundLocation ? foundLocation.trim() : '',
      eventId: validEventId,
      storageLocation: storageLocation.trim(),
      privateDetails: privateDetails ? privateDetails.trim() : '',
      status: 'AVAILABLE'
    });

    const populated = await FoundItem.findById(foundItem._id)
      .select('+privateDetails')
      .populate('eventId', 'title date venue category')
      .populate('uploadedBy', 'name email role');

    if (req.user.role === 'organizer') {
      const locationSuffix = foundItem.foundLocation ? ` at ${foundItem.foundLocation}` : '';
      await notifyActiveLostFoundAdmins(req.app.get('io'), {
        senderId: req.user._id,
        eventId: validEventId || undefined,
        title: 'Found Item Logged by Organizer',
        message: `${req.user.name} logged a found item "${foundItem.title}"${locationSuffix} (Storage: ${foundItem.storageLocation}).`,
        type: 'system',
        priority: 'medium',
        actionUrl: '/lost-found-admin/found-items'
      });
    }

    res.status(201).json({
      success: true,
      data: sanitizeFoundItemForAdmin(populated)
    });
  } catch (err) {
    cleanupUploadedFiles(files);
    res.status(400).json({ success: false, error: err.message });
  }
};

// @desc    Get found items (Role-scoped: LF Admin sees all + private fields; Student/Volunteer sees active public fields)
// @route   GET /api/lost-found/found
// @access  Private (LOST_FOUND_ADMIN, student, volunteer)
exports.getFoundItems = async (req, res) => {
  try {
    const isLFAdmin = req.user.role === 'LOST_FOUND_ADMIN';
    const isOrganizer = req.user.role === 'organizer';
    const { category, status, search, eventId } = req.query;

    const query = {};
    if (category && category !== 'ALL') query.category = category;
    if (eventId) query.eventId = eventId;

    if (isLFAdmin) {
      if (status && status !== 'ALL') query.status = status;
    } else if (isOrganizer) {
      // Organizers see their own uploaded items (any status) or active unreturned items
      query.$or = [
        { uploadedBy: req.user._id },
        { status: { $in: ['AVAILABLE', 'CLAIM_IN_PROGRESS'] } }
      ];
      if (status && status !== 'ALL') {
        query.status = status;
      }
    } else {
      // Students/Volunteers only see active, unreturned items
      query.status = { $in: ['AVAILABLE', 'CLAIM_IN_PROGRESS'] };
    }

    if (search && String(search).trim()) {
      const rx = new RegExp(String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      const searchCond = [
        { title: rx },
        { category: rx },
        { color: rx },
        { brand: rx },
        { foundLocation: rx }
      ];
      if (query.$or) {
        query.$and = [{ $or: query.$or }, { $or: searchCond }];
        delete query.$or;
      } else {
        query.$or = searchCond;
      }
    }

    let dbQuery = FoundItem.find(query)
      .populate('eventId', 'title date venue category')
      .populate('uploadedBy', 'name email role')
      .sort({ createdAt: -1 });

    if (isLFAdmin || isOrganizer) {
      dbQuery = dbQuery.select('+privateDetails');
    }

    const items = await dbQuery;
    const sanitized = items.map((item) => {
      if (isLFAdmin) return sanitizeFoundItemForAdmin(item);
      if (isOrganizer && String(item.uploadedBy?._id || item.uploadedBy) === String(req.user._id)) {
        return sanitizeFoundItemForAdmin(item);
      }
      return sanitizeFoundItemForPublic(item);
    });

    res.status(200).json({
      success: true,
      count: sanitized.length,
      data: sanitized
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
};

// @desc    Get single found item
// @route   GET /api/lost-found/found/:id
// @access  Private (LOST_FOUND_ADMIN, organizer, student, volunteer)
exports.getFoundItemById = async (req, res) => {
  try {
    const isLFAdmin = req.user.role === 'LOST_FOUND_ADMIN';
    const isOrganizer = req.user.role === 'organizer';
    let query = FoundItem.findById(req.params.id)
      .populate('eventId', 'title date venue category')
      .populate('uploadedBy', 'name email role');

    if (isLFAdmin || isOrganizer) {
      query = query.select('+privateDetails');
    }

    const item = await query;
    if (!item) {
      return res.status(404).json({ success: false, error: 'Found item not found' });
    }

    const isOwner = String(item.uploadedBy?._id || item.uploadedBy) === String(req.user._id);
    if (!isLFAdmin && !(isOrganizer && isOwner) && ['ARCHIVED'].includes(item.status)) {
      return res.status(404).json({ success: false, error: 'Found item is no longer active' });
    }

    res.status(200).json({
      success: true,
      data: isLFAdmin || (isOrganizer && isOwner) ? sanitizeFoundItemForAdmin(item) : sanitizeFoundItemForPublic(item)
    });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
};

// @desc    Update found item details
// @route   PATCH /api/lost-found/found/:id
// @access  Private (LOST_FOUND_ADMIN or Organizer owner)
exports.updateFoundItem = async (req, res) => {
  try {
    const existing = await FoundItem.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ success: false, error: 'Found item not found' });
    }
    if (
      req.user.role === 'organizer' &&
      String(existing.uploadedBy) !== String(req.user._id)
    ) {
      return res.status(403).json({
        success: false,
        error: 'Organizers can only edit found items they uploaded'
      });
    }

    const allowedFields = [
      'title',
      'description',
      'category',
      'color',
      'brand',
      'foundDate',
      'foundLocation',
      'eventId',
      'storageLocation',
      'privateDetails',
      ...(req.user.role === 'LOST_FOUND_ADMIN' ? ['status'] : [])
    ];

    const updates = {};
    for (const key of allowedFields) {
      if (req.body[key] !== undefined) {
        updates[key] = req.body[key] === '' && key === 'eventId' ? null : req.body[key];
      }
    }

    const item = await FoundItem.findByIdAndUpdate(req.params.id, updates, {
      returnDocument: 'after',
      runValidators: true
    })
      .select('+privateDetails')
      .populate('eventId', 'title date venue category')
      .populate('uploadedBy', 'name email role');

    res.status(200).json({
      success: true,
      data: sanitizeFoundItemForAdmin(item)
    });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
};

// @desc    Archive a found item
// @route   PATCH /api/lost-found/found/:id/archive
// @access  Private (LOST_FOUND_ADMIN or Organizer owner)
exports.archiveFoundItem = async (req, res) => {
  try {
    const item = await FoundItem.findById(req.params.id);
    if (!item) {
      return res.status(404).json({ success: false, error: 'Found item not found' });
    }
    if (
      req.user.role === 'organizer' &&
      String(item.uploadedBy) !== String(req.user._id)
    ) {
      return res.status(403).json({
        success: false,
        error: 'Organizers can only archive found items they uploaded'
      });
    }

    if (item.status === 'RETURNED') {
      return res.status(400).json({
        success: false,
        error: 'Returned items cannot be archived or re-opened'
      });
    }

    item.status = item.status === 'ARCHIVED' ? 'AVAILABLE' : 'ARCHIVED';
    await item.save();

    res.status(200).json({
      success: true,
      data: sanitizeFoundItemForAdmin(item)
    });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
};

// ============================================================================
// LOST ITEMS & LOCAL AI MATCHING
// ============================================================================

// @desc    Report a lost item (Student or Volunteer reports their own item)
// @route   POST /api/lost-found/lost
// @access  Private (student, volunteer)
exports.createLostItem = async (req, res) => {
  const files = req.files || [];
  try {
    const validation = validateUploadedImages(files);
    if (!validation.valid) {
      return res.status(400).json({ success: false, error: validation.error });
    }

    const {
      title,
      description,
      category,
      color,
      brand,
      lostDate,
      location,
      eventId,
      reporterContext
    } = req.body;

    if (!title || !description || !category || !color || !lostDate || !location) {
      cleanupUploadedFiles(files);
      return res.status(400).json({
        success: false,
        error: 'Please fill in all required lost item fields'
      });
    }

    // Prevent submitting reports on behalf of other users
    if (req.body.reportedBy && String(req.body.reportedBy) !== String(req.user._id)) {
      cleanupUploadedFiles(files);
      return res.status(403).json({
        success: false,
        error: 'You can only submit lost item reports for your own account'
      });
    }

    let validEventId = null;
    if (eventId) {
      const ev = await Event.findById(eventId).select('_id');
      if (!ev) {
        cleanupUploadedFiles(files);
        return res.status(404).json({ success: false, error: 'Associated event not found' });
      }
      validEventId = ev._id;
    }

    const imageUrls = files.map((f) => `/uploads/lost-found/${f.filename}`);

    let embedding;
    try {
      embedding = await generateEmbeddingForImageUrls(imageUrls);
    } catch (aiErr) {
      cleanupUploadedFiles(files);
      return res.status(503).json({
        success: false,
        error: `Local AI embedding failed: ${aiErr.message}. Ensure local OpenCLIP service is running.`
      });
    }

    const reporterRole = await resolveReporterRole(req.user, reporterContext);

    const lostItem = await LostItem.create({
      reportedBy: req.user._id,
      reporterRole,
      title: title.trim(),
      description: description.trim(),
      category,
      color: color.trim(),
      brand: brand ? brand.trim() : '',
      imageUrls,
      embedding,
      lostDate,
      location: location.trim(),
      eventId: validEventId,
      status: 'OPEN'
    });

    const io = req.app.get('io');

    await sendNotification(io, {
      recipientId: req.user._id,
      title: 'Lost Report Submitted',
      message: `Your lost report for "${lostItem.title}" has been recorded. Running local AI matching now.`,
      type: 'lost_report_submitted',
      priority: 'medium',
      actionUrl: `/lost-found/matches/${lostItem._id}`
    });

    // Run initial AI matching immediately against active unreturned found items
    let initialMatches = [];
    try {
      const eligibleFound = await FoundItem.find({
        status: { $in: ['AVAILABLE', 'CLAIM_IN_PROGRESS'] }
      })
        .select('+embedding')
        .populate('eventId', 'title date venue');

      if (eligibleFound.length > 0) {
        const lostWithEmbedding = await LostItem.findById(lostItem._id).select('+embedding');
        const ranked = await rankFoundCandidates(lostWithEmbedding, eligibleFound, DEFAULT_WEIGHTS, 5);
        const foundMap = new Map(eligibleFound.map((f) => [String(f._id), f]));

        initialMatches = ranked.matches
          .map((m) => {
            const fDoc = foundMap.get(String(m.foundItemId));
            if (!fDoc) return null;
            return {
              foundItem: sanitizeFoundItemForPublic(fDoc),
              similarityScore: m.score,
              rawCosine: m.rawCosine,
              breakdown: m.breakdown
            };
          })
          .filter(Boolean);

        if (initialMatches.length > 0) {
          lostItem.matchCount = initialMatches.length;
          lostItem.lastMatchedAt = new Date();
          if (initialMatches[0].similarityScore >= 45) {
            lostItem.status = 'MATCH_FOUND';
            await sendNotification(io, {
              recipientId: req.user._id,
              title: 'Potential AI Match Found',
              message: `Local AI found ${initialMatches.length} candidate(s) for "${lostItem.title}" (top similarity: ${initialMatches[0].similarityScore}%).`,
              type: 'lost_match_found',
              priority: 'high',
              actionUrl: `/lost-found/matches/${lostItem._id}`
            });
          }
          await lostItem.save();
        }
      }
    } catch (matchErr) {
      console.error('Initial AI match error:', matchErr.message);
    }

    const populated = await LostItem.findById(lostItem._id)
      .populate('eventId', 'title date venue category')
      .populate('reportedBy', 'name email collegeId department role');

    res.status(201).json({
      success: true,
      data: sanitizeLostItem(populated),
      initialMatches
    });
  } catch (err) {
    cleanupUploadedFiles(files);
    res.status(400).json({ success: false, error: err.message });
  }
};

// @desc    Get lost reports (LF Admin sees all; Student/Volunteer sees only own reports)
// @route   GET /api/lost-found/lost
// @access  Private (LOST_FOUND_ADMIN, student, volunteer)
exports.getLostItems = async (req, res) => {
  try {
    const isLFAdmin = req.user.role === 'LOST_FOUND_ADMIN';
    const { category, status, search, eventId } = req.query;

    const query = {};
    if (!isLFAdmin) {
      query.reportedBy = req.user._id;
    }
    if (category && category !== 'ALL') query.category = category;
    if (status && status !== 'ALL') query.status = status;
    if (eventId) query.eventId = eventId;

    if (search && String(search).trim()) {
      const rx = new RegExp(String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      query.$or = [
        { title: rx },
        { category: rx },
        { color: rx },
        { brand: rx },
        { location: rx }
      ];
    }

    const items = await LostItem.find(query)
      .populate('eventId', 'title date venue category')
      .populate('reportedBy', 'name email collegeId department role')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: items.length,
      data: items.map(sanitizeLostItem)
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
};

// @desc    Get single lost item report
// @route   GET /api/lost-found/lost/:id
// @access  Private (Owner or LOST_FOUND_ADMIN)
exports.getLostItemById = async (req, res) => {
  try {
    const item = await LostItem.findById(req.params.id)
      .populate('eventId', 'title date venue category')
      .populate('reportedBy', 'name email collegeId department role');

    if (!item) {
      return res.status(404).json({ success: false, error: 'Lost report not found' });
    }

    const isOwner = String(item.reportedBy?._id || item.reportedBy) === String(req.user._id);
    if (!isOwner && req.user.role !== 'LOST_FOUND_ADMIN') {
      return res.status(403).json({ success: false, error: 'Not authorized to view this lost report' });
    }

    res.status(200).json({
      success: true,
      data: sanitizeLostItem(item)
    });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
};

// @desc    Run local AI matching for a lost item against active unreturned found items
// @route   POST /api/lost-found/matches/:lostItemId
// @access  Private (Owner or LOST_FOUND_ADMIN)
exports.matchLostItem = async (req, res) => {
  try {
    const lostItem = await LostItem.findById(req.params.lostItemId)
      .select('+embedding')
      .populate('eventId', 'title date venue category')
      .populate('reportedBy', 'name email collegeId department');

    if (!lostItem) {
      return res.status(404).json({ success: false, error: 'Lost item report not found' });
    }

    const isOwner = String(lostItem.reportedBy?._id || lostItem.reportedBy) === String(req.user._id);
    const isLFAdmin = req.user.role === 'LOST_FOUND_ADMIN';
    if (!isOwner && !isLFAdmin) {
      return res.status(403).json({ success: false, error: 'Not authorized to match this report' });
    }

    if (!Array.isArray(lostItem.embedding) || lostItem.embedding.length === 0) {
      return res.status(422).json({
        success: false,
        error: 'Lost report has no stored image embedding'
      });
    }

    // Only active and unreturned found items are eligible
    const foundItems = await FoundItem.find({
      status: { $in: ['AVAILABLE', 'CLAIM_IN_PROGRESS'] }
    })
      .select('+embedding')
      .populate('eventId', 'title date venue category');

    const customWeights = req.body?.weights || DEFAULT_WEIGHTS;
    const topK = Math.min(10, Math.max(1, Number(req.body?.topK || 5)));

    const ranked = await rankFoundCandidates(lostItem, foundItems, customWeights, topK);
    const foundMap = new Map(foundItems.map((f) => [String(f._id), f]));

    const matches = ranked.matches
      .map((m) => {
        const doc = foundMap.get(String(m.foundItemId));
        if (!doc) return null;
        return {
          foundItem: isLFAdmin ? sanitizeFoundItemForAdmin(doc) : sanitizeFoundItemForPublic(doc),
          similarityScore: m.score,
          rawCosine: m.rawCosine,
          breakdown: m.breakdown
        };
      })
      .filter(Boolean);

    lostItem.matchCount = matches.length;
    lostItem.lastMatchedAt = new Date();
    if (lostItem.status === 'OPEN' && matches.length > 0 && matches[0].similarityScore >= 45) {
      lostItem.status = 'MATCH_FOUND';
      await sendNotification(req.app.get('io'), {
        recipientId: lostItem.reportedBy._id || lostItem.reportedBy,
        title: 'Potential AI Match Found',
        message: `Local AI found ${matches.length} similar item(s) for "${lostItem.title}".`,
        type: 'lost_match_found',
        priority: 'high',
        actionUrl: `/lost-found/matches/${lostItem._id}`
      });
    }
    await lostItem.save();

    res.status(200).json({
      success: true,
      data: {
        lostItem: sanitizeLostItem(lostItem),
        matches,
        weights: ranked.weights,
        engine: ranked.engine
      }
    });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
};

// ============================================================================
// CLAIMS & CRYPTOGRAPHIC TOKEN VERIFICATION
// ============================================================================

// @desc    Create a claim request & generate secure one-time token + QR
// @route   POST /api/lost-found/claims
// @access  Private (student, volunteer)
exports.createClaim = async (req, res) => {
  try {
    const { lostItemId, foundItemId, similarityScore, scoreBreakdown } = req.body;

    if (!lostItemId || !foundItemId) {
      return res.status(400).json({
        success: false,
        error: 'lostItemId and foundItemId are required'
      });
    }

    const [lostItem, foundItem] = await Promise.all([
      LostItem.findById(lostItemId).select('+embedding'),
      FoundItem.findById(foundItemId).select('+embedding')
    ]);

    if (!lostItem) {
      return res.status(404).json({ success: false, error: 'Lost report not found' });
    }
    if (String(lostItem.reportedBy) !== String(req.user._id)) {
      return res.status(403).json({
        success: false,
        error: 'You can only submit claims for your own lost item reports'
      });
    }

    if (!foundItem) {
      return res.status(404).json({ success: false, error: 'Found item not found' });
    }

    if (!['AVAILABLE', 'CLAIM_IN_PROGRESS'].includes(foundItem.status)) {
      return res.status(400).json({
        success: false,
        error: `This item cannot be claimed because its status is ${foundItem.status}`
      });
    }

    const existingPending = await Claim.findOne({
      claimantId: req.user._id,
      foundItemId: foundItem._id,
      status: 'CLAIM_PENDING'
    });
    if (existingPending) {
      return res.status(409).json({
        success: false,
        error: 'You already have an active pending claim for this item',
        claimId: existingPending._id
      });
    }

    // Recompute real score server-side when possible so scores cannot be fabricated by client
    let verifiedScore = Number(similarityScore || 0);
    let verifiedBreakdown = scoreBreakdown || {};
    if (lostItem.embedding?.length && foundItem.embedding?.length) {
      const ranked = await rankFoundCandidates(lostItem, [foundItem], DEFAULT_WEIGHTS, 1);
      if (ranked.matches.length > 0) {
        verifiedScore = ranked.matches[0].score;
        verifiedBreakdown = ranked.matches[0].breakdown;
      }
    }

    const rawToken = generateClaimToken();
    const tokenHash = hashClaimToken(rawToken);
    const tokenEncrypted = encryptClaimToken(rawToken);
    const tokenMasked = maskClaimToken(rawToken);
    const tokenExpiry = new Date(Date.now() + CLAIM_TOKEN_TTL_HOURS * 60 * 60 * 1000);
    const qrCode = await generateClaimQRCode(rawToken);

    const claimantRole = lostItem.reporterRole || (req.user.role === 'volunteer' ? 'volunteer' : 'student');

    const claim = await Claim.create({
      lostItemId: lostItem._id,
      foundItemId: foundItem._id,
      claimantId: req.user._id,
      claimantRole,
      similarityScore: verifiedScore,
      scoreBreakdown: verifiedBreakdown,
      tokenHash,
      tokenEncrypted,
      tokenMasked,
      tokenExpiry,
      status: 'CLAIM_PENDING',
      auditLogs: [
        {
          action: 'CLAIM_SUBMITTED',
          actorId: req.user._id,
          actorRole: claimantRole,
          note: `Claim submitted with AI match score ${verifiedScore}%`,
          timestamp: new Date()
        }
      ]
    });

    if (foundItem.status === 'AVAILABLE') {
      foundItem.status = 'CLAIM_IN_PROGRESS';
      await foundItem.save();
    }

    lostItem.status = 'CLAIM_PENDING';
    await lostItem.save();

    const io = req.app.get('io');
    await Promise.all([
      sendNotification(io, {
        recipientId: req.user._id,
        title: 'Claim Submitted & Token Generated',
        message: `Your claim token ${rawToken} is ready for "${foundItem.title}". Visit the Lost & Found Department before ${tokenExpiry.toLocaleString()} with your College ID.`,
        type: 'claim_token_generated',
        priority: 'high',
        actionUrl: `/lost-found/claims/${claim._id}`
      }),
      notifyActiveLostFoundAdmins(io, {
        senderId: req.user._id,
        title: 'New Lost & Found Claim Submitted',
        message: `${req.user.name} submitted a claim for "${foundItem.title}" (${verifiedScore}% AI match).`,
        type: 'claim_submitted',
        priority: 'medium',
        actionUrl: '/lost-found-admin/pending-claims'
      })
    ]);

    const populatedClaim = await Claim.findById(claim._id)
      .populate('lostItemId', 'title category color brand imageUrls lostDate location')
      .populate('foundItemId', 'title category color brand imageUrls foundDate foundLocation status eventId')
      .populate({
        path: 'foundItemId',
        populate: { path: 'eventId', select: 'title' }
      });

    res.status(201).json({
      success: true,
      data: {
        claim: populatedClaim,
        token: rawToken,
        qrCode,
        instructions:
          'Visit the Lost & Found Department room with this one-time token/QR code and your valid College ID. A Lost & Found Admin will physically verify ownership before handover.'
      }
    });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
};

// @desc    Get current student/volunteer's own claims
// @route   GET /api/lost-found/claims/my
// @access  Private (student, volunteer)
exports.getMyClaims = async (req, res) => {
  try {
    const claims = await Claim.find({ claimantId: req.user._id })
      .select('+tokenEncrypted')
      .populate('lostItemId', 'title category color brand imageUrls lostDate location status')
      .populate({
        path: 'foundItemId',
        select: 'title category color brand imageUrls foundDate foundLocation status eventId',
        populate: { path: 'eventId', select: 'title' }
      })
      .sort({ createdAt: -1 });

    const now = new Date();
    const enriched = await Promise.all(
      claims.map(async (c) => {
        const obj = c.toObject();
        delete obj.tokenHash;
        delete obj.tokenEncrypted;

        if (c.status === 'CLAIM_PENDING' && c.tokenExpiry > now && !c.tokenUsedAt && c.tokenEncrypted) {
          const decrypted = decryptClaimToken(c.tokenEncrypted);
          if (decrypted) {
            obj.token = decrypted;
            obj.qrCode = await generateClaimQRCode(decrypted);
          }
        }
        return obj;
      })
    );

    res.status(200).json({
      success: true,
      count: enriched.length,
      data: enriched
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
};

// @desc    Get single claim details (Claimant owner or LOST_FOUND_ADMIN)
// @route   GET /api/lost-found/claims/:id
// @access  Private (Owner or LOST_FOUND_ADMIN)
exports.getClaimById = async (req, res) => {
  try {
    const isLFAdmin = req.user.role === 'LOST_FOUND_ADMIN';
    let query = Claim.findById(req.params.id)
      .select('+tokenEncrypted')
      .populate('claimantId', 'name email collegeId department year role')
      .populate('reviewedBy', 'name email')
      .populate('lostItemId', 'title description category color brand imageUrls lostDate location status')
      .populate({
        path: 'foundItemId',
        select: isLFAdmin
          ? '+privateDetails title description category color brand imageUrls foundDate foundLocation storageLocation status eventId'
          : 'title description category color brand imageUrls foundDate foundLocation status eventId',
        populate: { path: 'eventId', select: 'title' }
      });

    const claim = await query;
    if (!claim) {
      return res.status(404).json({ success: false, error: 'Claim not found' });
    }

    const isOwner = String(claim.claimantId?._id || claim.claimantId) === String(req.user._id);
    if (!isOwner && !isLFAdmin) {
      return res.status(403).json({ success: false, error: 'Not authorized to view this claim' });
    }

    const obj = claim.toObject();
    delete obj.tokenHash;
    delete obj.tokenEncrypted;

    if (
      claim.status === 'CLAIM_PENDING' &&
      claim.tokenExpiry > new Date() &&
      !claim.tokenUsedAt &&
      claim.tokenEncrypted
    ) {
      const decrypted = decryptClaimToken(claim.tokenEncrypted);
      if (decrypted) {
        obj.token = decrypted;
        obj.qrCode = await generateClaimQRCode(decrypted);
      }
    }

    res.status(200).json({
      success: true,
      data: obj
    });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
};

// @desc    Get all claims (LOST_FOUND_ADMIN only)
// @route   GET /api/lost-found/claims
// @access  Private (LOST_FOUND_ADMIN)
exports.getAllClaims = async (req, res) => {
  try {
    const { status, search } = req.query;
    const query = {};
    if (status && status !== 'ALL') {
      query.status = status;
    }

    const claims = await Claim.find(query)
      .populate('claimantId', 'name email collegeId department role')
      .populate('reviewedBy', 'name email')
      .populate('lostItemId', 'title category color brand imageUrls lostDate location')
      .populate({
        path: 'foundItemId',
        select: '+privateDetails title category color brand imageUrls foundDate foundLocation storageLocation status eventId',
        populate: { path: 'eventId', select: 'title' }
      })
      .sort({ createdAt: -1 });

    let filtered = claims;
    if (search && String(search).trim()) {
      const q = String(search).trim().toLowerCase();
      filtered = claims.filter(
        (c) =>
          c.claimantId?.name?.toLowerCase().includes(q) ||
          c.claimantId?.email?.toLowerCase().includes(q) ||
          c.claimantId?.collegeId?.toLowerCase().includes(q) ||
          c.foundItemId?.title?.toLowerCase().includes(q) ||
          c.lostItemId?.title?.toLowerCase().includes(q) ||
          c.tokenMasked?.toLowerCase().includes(q)
      );
    }

    res.status(200).json({
      success: true,
      count: filtered.length,
      data: filtered
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
};

// @desc    Verify claim token (manual entry or QR scan) - fetches dossier for physical verification
// @route   POST /api/lost-found/claims/verify-token
// @access  Private (LOST_FOUND_ADMIN)
exports.verifyClaimToken = async (req, res) => {
  try {
    const rawInput = req.body?.token;
    if (!rawInput || typeof rawInput !== 'string' || !rawInput.trim()) {
      return res.status(400).json({ success: false, error: 'Please provide a claim token' });
    }

    // Support raw token or JSON payload containing token
    let candidateToken = rawInput.trim();
    if (candidateToken.startsWith('{')) {
      try {
        const parsed = JSON.parse(candidateToken);
        candidateToken = parsed.token || parsed.claimToken || candidateToken;
      } catch {
        // use raw string
      }
    }

    const tokenHash = hashClaimToken(candidateToken);
    const claim = await Claim.findOne({ tokenHash })
      .populate('claimantId', 'name email collegeId department year role')
      .populate('reviewedBy', 'name email')
      .populate('lostItemId', 'title description category color brand imageUrls lostDate location')
      .populate({
        path: 'foundItemId',
        select: '+privateDetails title description category color brand imageUrls foundDate foundLocation storageLocation status eventId',
        populate: { path: 'eventId', select: 'title' }
      });

    if (!claim) {
      return res.status(404).json({
        success: false,
        error: 'Invalid claim token. No matching claim record found.'
      });
    }

    if (claim.tokenUsedAt || claim.status === 'COMPLETED') {
      return res.status(400).json({
        success: false,
        error: `This token has already been used (${claim.status}). Single-use tokens cannot be reused.`
      });
    }

    if (claim.status === 'REJECTED') {
      return res.status(400).json({
        success: false,
        error: 'This claim was already rejected and its token has been invalidated.'
      });
    }

    const now = new Date();
    if (claim.status === 'EXPIRED' || claim.tokenExpiry <= now) {
      if (claim.status === 'CLAIM_PENDING') {
        await Claim.findOneAndUpdate(
          { _id: claim._id, status: 'CLAIM_PENDING' },
          {
            $set: { status: 'EXPIRED' },
            $unset: { tokenEncrypted: 1 },
            $push: {
              auditLogs: {
                action: 'TOKEN_EXPIRED_ON_VERIFY',
                actorId: req.user._id,
                actorRole: 'LOST_FOUND_ADMIN',
                note: 'Token expired before physical verification',
                timestamp: now
              }
            }
          }
        );
      }
      return res.status(400).json({
        success: false,
        error: 'This claim token has expired and can no longer be verified.'
      });
    }

    if (claim.foundItemId?.status === 'RETURNED') {
      return res.status(409).json({
        success: false,
        error: 'The associated found item has already been marked as RETURNED.'
      });
    }

    res.status(200).json({
      success: true,
      data: claim
    });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
};

// @desc    Approve claim & complete physical handover atomically
// @route   POST /api/lost-found/claims/:id/approve
// @access  Private (LOST_FOUND_ADMIN)
exports.approveClaimHandover = async (req, res) => {
  try {
    const { confirmHandover, notes } = req.body;
    if (confirmHandover !== true) {
      return res.status(400).json({
        success: false,
        error: 'Physical handover confirmation is required before completing approval.'
      });
    }

    const now = new Date();

    // Atomic conditional update prevents double completion or reuse of expired/used tokens
    const updatedClaim = await Claim.findOneAndUpdate(
      {
        _id: req.params.id,
        status: 'CLAIM_PENDING',
        tokenUsedAt: null,
        tokenExpiry: { $gt: now }
      },
      {
        $set: {
          status: 'COMPLETED',
          tokenUsedAt: now,
          reviewedBy: req.user._id,
          reviewedAt: now,
          completedAt: now
        },
        $unset: { tokenEncrypted: 1 },
        $push: {
          auditLogs: {
            action: 'HANDOVER_APPROVED_COMPLETED',
            actorId: req.user._id,
            actorRole: 'LOST_FOUND_ADMIN',
            note: notes ? String(notes).trim() : 'Physical identity and item verified; handover completed.',
            timestamp: now
          }
        }
      },
      { returnDocument: 'after' }
    );

    if (!updatedClaim) {
      return res.status(409).json({
        success: false,
        error: 'Claim is no longer pending, already completed/rejected, or token has expired.'
      });
    }

    // Atomic conditional update on FoundItem prevents two claims completing handover for the same physical item
    const updatedFound = await FoundItem.findOneAndUpdate(
      {
        _id: updatedClaim.foundItemId,
        status: { $in: ['AVAILABLE', 'CLAIM_IN_PROGRESS'] }
      },
      { $set: { status: 'RETURNED' } },
      { returnDocument: 'after' }
    );

    if (!updatedFound) {
      // Revert claim if item was simultaneously returned by another handover
      await Claim.findByIdAndUpdate(updatedClaim._id, {
        $set: {
          status: 'REJECTED',
          rejectionReason: 'Item was already handed over in a concurrent verification.',
          reviewedBy: req.user._id,
          reviewedAt: now
        },
        $unset: { tokenEncrypted: 1 }
      });
      return res.status(409).json({
        success: false,
        error: 'This found item was already returned by another handover.'
      });
    }

    await LostItem.findByIdAndUpdate(updatedClaim.lostItemId, {
      $set: { status: 'CLOSED' }
    });

    // Reject and invalidate any competing pending claims on the same found item
    const competingClaims = await Claim.find({
      foundItemId: updatedClaim.foundItemId,
      _id: { $ne: updatedClaim._id },
      status: 'CLAIM_PENDING'
    });

    const io = req.app.get('io');

    for (const other of competingClaims) {
      await Claim.updateOne(
        { _id: other._id, status: 'CLAIM_PENDING' },
        {
          $set: {
            status: 'REJECTED',
            tokenUsedAt: now,
            rejectionReason: 'Found item was verified and handed over to another confirmed claimant.',
            reviewedBy: req.user._id,
            reviewedAt: now
          },
          $unset: { tokenEncrypted: 1 },
          $push: {
            auditLogs: {
              action: 'AUTO_REJECTED_ON_ITEM_RETURN',
              actorId: req.user._id,
              actorRole: 'LOST_FOUND_ADMIN',
              note: 'Competing claim closed after physical handover',
              timestamp: now
            }
          }
        }
      );

      await sendNotification(io, {
        recipientId: other.claimantId,
        senderId: req.user._id,
        title: 'Claim Closed — Item Returned',
        message: `The item "${updatedFound.title}" has been handed over to its verified owner.`,
        type: 'claim_rejected',
        priority: 'medium',
        actionUrl: `/lost-found/claims/${other._id}`
      });
    }

    await Promise.all([
      sendNotification(io, {
        recipientId: updatedClaim.claimantId,
        senderId: req.user._id,
        title: 'Claim Approved',
        message: `Your ownership claim for "${updatedFound.title}" was approved by Lost & Found Admin.`,
        type: 'claim_approved',
        priority: 'high',
        actionUrl: `/lost-found/claims/${updatedClaim._id}`
      }),
      sendNotification(io, {
        recipientId: updatedClaim.claimantId,
        senderId: req.user._id,
        title: 'Item Successfully Handed Over',
        message: `Handover complete for "${updatedFound.title}". Your claim token is now closed.`,
        type: 'item_handed_over',
        priority: 'high',
        actionUrl: `/lost-found/claims/${updatedClaim._id}`
      })
    ]);

    const finalClaim = await Claim.findById(updatedClaim._id)
      .populate('claimantId', 'name email collegeId department role')
      .populate('reviewedBy', 'name email')
      .populate('lostItemId', 'title category color brand imageUrls')
      .populate('foundItemId', 'title category color brand imageUrls foundDate foundLocation status');

    res.status(200).json({
      success: true,
      data: finalClaim
    });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
};

// @desc    Reject claim and invalidate token
// @route   POST /api/lost-found/claims/:id/reject
// @access  Private (LOST_FOUND_ADMIN)
exports.rejectClaim = async (req, res) => {
  try {
    const reason = req.body?.rejectionReason;
    if (!reason || !String(reason).trim()) {
      return res.status(400).json({
        success: false,
        error: 'A rejection reason is required'
      });
    }

    const now = new Date();
    const updatedClaim = await Claim.findOneAndUpdate(
      {
        _id: req.params.id,
        status: 'CLAIM_PENDING',
        tokenUsedAt: null
      },
      {
        $set: {
          status: 'REJECTED',
          tokenUsedAt: now,
          rejectionReason: String(reason).trim(),
          reviewedBy: req.user._id,
          reviewedAt: now
        },
        $unset: { tokenEncrypted: 1 },
        $push: {
          auditLogs: {
            action: 'CLAIM_REJECTED',
            actorId: req.user._id,
            actorRole: 'LOST_FOUND_ADMIN',
            note: String(reason).trim(),
            timestamp: now
          }
        }
      },
      { returnDocument: 'after' }
    );

    if (!updatedClaim) {
      return res.status(409).json({
        success: false,
        error: 'Claim is not in pending state or has already been processed.'
      });
    }

    // Restore FoundItem to AVAILABLE if no other pending claims remain and it hasn't been returned
    const otherPendingOnFound = await Claim.countDocuments({
      foundItemId: updatedClaim.foundItemId,
      status: 'CLAIM_PENDING'
    });
    if (otherPendingOnFound === 0) {
      await FoundItem.updateOne(
        { _id: updatedClaim.foundItemId, status: 'CLAIM_IN_PROGRESS' },
        { $set: { status: 'AVAILABLE' } }
      );
    }

    // Restore LostItem status if no other pending claims on it
    const otherPendingOnLost = await Claim.countDocuments({
      lostItemId: updatedClaim.lostItemId,
      status: 'CLAIM_PENDING'
    });
    if (otherPendingOnLost === 0) {
      await LostItem.updateOne(
        { _id: updatedClaim.lostItemId, status: 'CLAIM_PENDING' },
        { $set: { status: 'MATCH_FOUND' } }
      );
    }

    const foundItem = await FoundItem.findById(updatedClaim.foundItemId).select('title');

    await sendNotification(req.app.get('io'), {
      recipientId: updatedClaim.claimantId,
      senderId: req.user._id,
      title: 'Claim Rejected',
      message: `Your claim for "${foundItem?.title || 'item'}" was rejected. Reason: ${updatedClaim.rejectionReason}`,
      type: 'claim_rejected',
      priority: 'high',
      actionUrl: `/lost-found/claims/${updatedClaim._id}`
    });

    const populated = await Claim.findById(updatedClaim._id)
      .populate('claimantId', 'name email collegeId department role')
      .populate('reviewedBy', 'name email')
      .populate('lostItemId', 'title category color brand imageUrls')
      .populate('foundItemId', 'title category color brand imageUrls foundDate foundLocation status');

    res.status(200).json({
      success: true,
      data: populated
    });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
};
