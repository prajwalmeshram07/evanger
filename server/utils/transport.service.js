const Event = require('../models/Event');
const EventTransport = require('../models/EventTransport');
const Bus = require('../models/Bus');
const BusAssignment = require('../models/BusAssignment');
const BusTrackingPermission = require('../models/BusTrackingPermission');
const BusLocation = require('../models/BusLocation');
const EventVolunteer = require('../models/EventVolunteer');
const Registration = require('../models/Registration');
const User = require('../models/User');

// In-memory live location & write-throttle cache keyed by busId string
const liveBusCache = new Map();

const DB_WRITE_INTERVAL_MS = 10000; // Persist latest location at most every 10s
const TRAIL_MIN_DISTANCE_KM = 0.04; // Sample trail point every ~40m
const TRAIL_MAX_POINTS = 30;
const STALE_THRESHOLD_MS = 45000; // Mark bus offline if no GPS update for 45s

const BUS_MARKER_PALETTE = [
  '#B6F500',
  '#38BDF8',
  '#F472B6',
  '#FB923C',
  '#A78BFA',
  '#34D399',
  '#FBBF24',
  '#60A5FA',
];

function pickBusColor(index = 0) {
  return BUS_MARKER_PALETTE[index % BUS_MARKER_PALETTE.length];
}

function haversineDistanceKm(lat1, lng1, lat2, lng2) {
  if (
    !Number.isFinite(lat1) ||
    !Number.isFinite(lng1) ||
    !Number.isFinite(lat2) ||
    !Number.isFinite(lng2)
  ) {
    return null;
  }
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function validateCoordinates(payload) {
  if (!payload || typeof payload !== 'object') {
    return { valid: false, error: 'Missing coordinate payload' };
  }

  const lat = Number(payload.latitude);
  const lng = Number(payload.longitude);

  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return { valid: false, error: 'Latitude and longitude must be valid numbers' };
  }
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    return { valid: false, error: 'Coordinates out of valid geographic bounds' };
  }
  if (lat === 0 && lng === 0) {
    return { valid: false, error: 'Invalid (0, 0) coordinates rejected' };
  }

  let accuracy = null;
  if (payload.accuracy !== undefined && payload.accuracy !== null && payload.accuracy !== '') {
    const acc = Number(payload.accuracy);
    if (!Number.isFinite(acc) || acc < 0) {
      return { valid: false, error: 'Invalid GPS accuracy value' };
    }
    accuracy = Math.round(acc * 10) / 10;
  }

  let speed = null;
  if (payload.speed !== undefined && payload.speed !== null && payload.speed !== '') {
    const spd = Number(payload.speed);
    if (Number.isFinite(spd) && spd >= 0 && spd < 80) {
      speed = Math.round(spd * 100) / 100;
    }
  }

  let heading = null;
  if (payload.heading !== undefined && payload.heading !== null && payload.heading !== '') {
    const hdg = Number(payload.heading);
    if (Number.isFinite(hdg) && hdg >= 0 && hdg <= 360) {
      heading = Math.round(hdg);
    }
  }

  const gpsTimestamp = payload.timestamp ? new Date(payload.timestamp) : new Date();
  const safeTimestamp = Number.isNaN(gpsTimestamp.getTime()) ? new Date() : gpsTimestamp;

  return {
    valid: true,
    coords: {
      latitude: lat,
      longitude: lng,
      accuracy,
      speed,
      heading,
      gpsTimestamp: safeTimestamp,
    },
  };
}

function getDestinationCoords(bus, eventTransport) {
  if (
    Number.isFinite(bus?.destinationLocation?.latitude) &&
    Number.isFinite(bus?.destinationLocation?.longitude)
  ) {
    return {
      name: bus.destinationLocation.name || eventTransport?.destinationName || 'Event Destination',
      latitude: bus.destinationLocation.latitude,
      longitude: bus.destinationLocation.longitude,
    };
  }
  if (
    Number.isFinite(eventTransport?.destinationLat) &&
    Number.isFinite(eventTransport?.destinationLng)
  ) {
    return {
      name: eventTransport.destinationName || 'Event Destination',
      latitude: eventTransport.destinationLat,
      longitude: eventTransport.destinationLng,
    };
  }
  return null;
}

function computeEtaAndDistance(lat, lng, speedMs, bus, eventTransport) {
  const dest = getDestinationCoords(bus, eventTransport);
  if (!dest) {
    return {
      remainingDistanceKm: null,
      etaMinutes: null,
      etaText: 'Destination coords not set',
      arrived: false,
    };
  }

  const straightKm = haversineDistanceKm(lat, lng, dest.latitude, dest.longitude);
  if (straightKm === null) {
    return {
      remainingDistanceKm: null,
      etaMinutes: null,
      etaText: 'Calculating...',
      arrived: false,
    };
  }

  // Apply realistic road detour factor (1.22x) when > 150m away
  const roadKm = straightKm <= 0.15 ? straightKm : straightKm * 1.22;
  const roundedKm = Math.round(roadKm * 100) / 100;

  if (straightKm <= 0.1) {
    return {
      remainingDistanceKm: roundedKm,
      etaMinutes: 0,
      etaText: 'Arrived at venue',
      arrived: true,
    };
  }

  // Use live speed if bus is moving (>= 1.5 m/s ~ 5.4 km/h), else assume 25 km/h average shuttle speed
  const speedKmh =
    Number.isFinite(speedMs) && speedMs >= 1.5
      ? Math.min(Math.max(speedMs * 3.6, 12), 70)
      : 25;

  const etaMinutes = Math.max(1, Math.round((roadKm / speedKmh) * 60));
  const etaText =
    etaMinutes >= 60
      ? `${Math.floor(etaMinutes / 60)}h ${etaMinutes % 60}m`
      : `${etaMinutes} min${etaMinutes === 1 ? '' : 's'}`;

  return {
    remainingDistanceKm: roundedKm,
    etaMinutes,
    etaText,
    arrived: false,
  };
}

function isWithinTrackingWindow(eventTransport, event) {
  if (!event) {
    return { allowed: false, windowStatus: 'event_ended', reason: 'Event not found' };
  }
  if (event.status === 'ended' || event.status === 'rejected') {
    return {
      allowed: false,
      windowStatus: 'event_ended',
      reason: 'Event has ended; transport tracking is closed',
    };
  }
  if (!eventTransport) {
    return {
      allowed: true,
      windowStatus: 'open',
      reason: 'Tracking window active',
    };
  }
  if (eventTransport.isSessionClosed) {
    return {
      allowed: false,
      windowStatus: 'closed',
      reason: 'Transport tracking session has been closed by the organizer',
    };
  }

  const now = Date.now();
  if (eventTransport.trackingWindowStart) {
    const startMs = new Date(eventTransport.trackingWindowStart).getTime();
    if (Number.isFinite(startMs) && now < startMs) {
      return {
        allowed: false,
        windowStatus: 'scheduled',
        reason: `Tracking window opens at ${new Date(startMs).toLocaleString()}`,
      };
    }
  }
  if (eventTransport.trackingWindowEnd) {
    const endMs = new Date(eventTransport.trackingWindowEnd).getTime();
    if (Number.isFinite(endMs) && now > endMs) {
      return {
        allowed: false,
        windowStatus: 'closed',
        reason: 'Event tracking window has closed',
      };
    }
  }

  return {
    allowed: true,
    windowStatus: 'open',
    reason: 'Tracking window active',
  };
}

async function getUserTransportRole(eventId, userId, userRoleHint = null) {
  if (!eventId || !userId) return null;

  let role = userRoleHint;
  if (!role) {
    const userDoc = await User.findById(userId).select('role').lean();
    if (!userDoc) return null;
    role = userDoc.role;
  }

  if (role === 'admin') return 'admin';

  const event = await Event.findById(eventId).select('organizer').lean();
  if (!event) return null;

  if (String(event.organizer) === String(userId)) {
    return 'organizer';
  }

  const [hasBusAssignment, hasEventVolunteer, hasRegistration] = await Promise.all([
    BusAssignment.exists({ eventId, volunteerId: userId, status: 'assigned' }),
    EventVolunteer.exists({ eventId, userId }),
    Registration.exists({ event: eventId, student: userId, registrationStatus: 'registered' }),
  ]);

  if (hasBusAssignment || hasEventVolunteer) return 'volunteer';
  if (hasRegistration) return 'student';

  return null;
}

async function ensureEventTransport(eventId, organizerId = null) {
  const event = await Event.findById(eventId).lean();
  if (!event) return null;

  let transport = await EventTransport.findOne({ eventId });
  if (!transport && organizerId) {
    // Default tracking window: whole event day (or now -> event day + 24h)
    const eventDate = new Date(event.date || Date.now());
    const startOfDay = new Date(eventDate);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(eventDate);
    endOfDay.setHours(23, 59, 59, 999);
    if (endOfDay.getTime() < Date.now()) {
      endOfDay.setTime(Date.now() + 12 * 60 * 60 * 1000);
    }

    try {
      transport = await EventTransport.create({
        eventId,
        organizerId: event.organizer || organizerId,
        destinationName: event.venue || 'Event Venue',
        trackingWindowStart: startOfDay,
        trackingWindowEnd: endOfDay,
      });
    } catch (err) {
      if (err.code === 11000) {
        transport = await EventTransport.findOne({ eventId });
      } else {
        throw err;
      }
    }
  }
  return transport;
}

async function authorizeGpsSender(busId, userId, userRoleHint = null) {
  if (!busId || !userId) {
    return { allowed: false, code: 'UNAUTHORIZED', reason: 'Missing busId or user authentication' };
  }

  const bus = await Bus.findById(busId);
  if (!bus) {
    return { allowed: false, code: 'BUS_NOT_FOUND', reason: 'Bus not found' };
  }

  const event = await Event.findById(bus.eventId);
  if (!event) {
    return { allowed: false, code: 'EVENT_NOT_FOUND', reason: 'Event not found' };
  }

  const eventTransport = await EventTransport.findOne({ eventId: bus.eventId });
  const windowCheck = isWithinTrackingWindow(eventTransport, event);
  if (!windowCheck.allowed) {
    return { allowed: false, code: 'WINDOW_CLOSED', reason: windowCheck.reason };
  }

  let role = userRoleHint;
  if (!role) {
    const userDoc = await User.findById(userId).select('role').lean();
    if (!userDoc) return { allowed: false, code: 'UNAUTHORIZED', reason: 'User not found' };
    role = userDoc.role;
  }

  const isOrganizerOrAdmin =
    role === 'admin' || String(event.organizer) === String(userId);

  if (isOrganizerOrAdmin) {
    return { allowed: true, senderRole: 'organizer', bus, event, eventTransport };
  }

  // Strict volunteer assignment + explicit GPS permission check
  const assignment = await BusAssignment.findOne({
    busId: bus._id,
    volunteerId: userId,
    status: 'assigned',
  });

  if (!assignment) {
    return {
      allowed: false,
      code: 'NOT_ASSIGNED',
      reason: 'You are not assigned to this bus',
    };
  }

  const permission = await BusTrackingPermission.findOne({
    busId: bus._id,
    volunteerId: userId,
  });

  if (!permission || !permission.canTrackGPS || permission.permissionStatus !== 'granted') {
    return {
      allowed: false,
      code: 'PERMISSION_REVOKED',
      reason: 'GPS tracking permission has not been granted or was revoked by the organizer',
    };
  }

  return {
    allowed: true,
    senderRole: 'volunteer',
    bus,
    event,
    eventTransport,
    assignment,
    permission,
  };
}

async function processLocationUpdate({ busId, userId, userRole, payload, io }) {
  const coordCheck = validateCoordinates(payload);
  if (!coordCheck.valid) {
    return { success: false, code: 'INVALID_COORDS', error: coordCheck.error };
  }

  const authCheck = await authorizeGpsSender(busId, userId, userRole);
  if (!authCheck.allowed) {
    return { success: false, code: authCheck.code, error: authCheck.reason };
  }

  const { bus, eventTransport } = authCheck;
  const { latitude, longitude, accuracy, speed, heading, gpsTimestamp } = coordCheck.coords;
  const now = new Date();
  const busKey = String(bus._id);

  const etaData = computeEtaAndDistance(latitude, longitude, speed, bus, eventTransport);

  const nextStatus = etaData.arrived ? 'arrived' : 'active';
  if (bus.trackingStatus !== nextStatus || !bus.isTrackingEnabled) {
    bus.trackingStatus = nextStatus;
    bus.isTrackingEnabled = true;
    if (!bus.trackingStartedAt) bus.trackingStartedAt = now;
    await bus.save();
  }

  const cached = liveBusCache.get(busKey);
  const existingDbLoc = cached
    ? null
    : await BusLocation.findOne({ busId: bus._id }).lean();

  let trail = cached?.recentTrail || existingDbLoc?.recentTrail || [];
  const lastTrailPoint = trail[trail.length - 1];
  const distFromLastTrail = lastTrailPoint
    ? haversineDistanceKm(lastTrailPoint.lat, lastTrailPoint.lng, latitude, longitude)
    : Infinity;

  if (!lastTrailPoint || distFromLastTrail >= TRAIL_MIN_DISTANCE_KM) {
    trail = [...trail, { lat: latitude, lng: longitude, ts: now }].slice(-TRAIL_MAX_POINTS);
  }

  const liveSnapshot = {
    eventId: String(bus.eventId),
    busId: busKey,
    busNumber: bus.busNumber,
    registrationNumber: bus.registrationNumber,
    volunteerId: String(userId),
    latitude,
    longitude,
    accuracy,
    speed,
    heading,
    remainingDistanceKm: etaData.remainingDistanceKm,
    etaMinutes: etaData.etaMinutes,
    etaText: etaData.etaText,
    trackingStatus: nextStatus,
    gpsTimestamp: gpsTimestamp.toISOString(),
    lastUpdatedAt: now.toISOString(),
    recentTrail: trail,
    lastDbWriteMs: cached?.lastDbWriteMs || 0,
  };

  // Throttle MongoDB writes to avoid hammering Atlas on rapid GPS updates
  const elapsedSinceWrite = now.getTime() - (cached?.lastDbWriteMs || 0);
  const movedSignificantly = cached
    ? (haversineDistanceKm(cached.latitude, cached.longitude, latitude, longitude) || 0) >= 0.03
    : true;

  if (!cached || elapsedSinceWrite >= DB_WRITE_INTERVAL_MS || movedSignificantly || etaData.arrived) {
    liveSnapshot.lastDbWriteMs = now.getTime();
    await BusLocation.findOneAndUpdate(
      { busId: bus._id },
      {
        $set: {
          eventId: bus.eventId,
          busId: bus._id,
          volunteerId: userId,
          latitude,
          longitude,
          accuracy,
          speed,
          heading,
          remainingDistanceKm: etaData.remainingDistanceKm,
          etaMinutes: etaData.etaMinutes,
          etaText: etaData.etaText,
          gpsTimestamp,
          lastUpdatedAt: now,
          recentTrail: trail,
        },
      },
      { upsert: true, returnDocument: 'after' }
    );
  }

  liveBusCache.set(busKey, liveSnapshot);

  if (io) {
    const broadcastPayload = {
      ...liveSnapshot,
      lastDbWriteMs: undefined,
    };
    io.to(`event_transport_${bus.eventId}`).emit('bus:location_updated', broadcastPayload);
    io.to(`bus_${busKey}`).emit('bus:location_updated', broadcastPayload);
  }

  return { success: true, data: liveSnapshot };
}

async function buildEventTransportOverview(eventId) {
  const event = await Event.findById(eventId)
    .select('title date time venue status organizer')
    .populate('organizer', 'name email')
    .lean();

  if (!event) return null;

  const [transport, buses, assignments, permissions, locations] = await Promise.all([
    EventTransport.findOne({ eventId }).lean(),
    Bus.find({ eventId }).sort({ createdAt: 1 }).lean(),
    BusAssignment.find({ eventId, status: 'assigned' })
      .populate('volunteerId', 'name email collegeId department')
      .populate('assignedBy', 'name email')
      .lean(),
    BusTrackingPermission.find({ eventId })
      .populate('volunteerId', 'name email collegeId')
      .populate('grantedBy', 'name email')
      .populate('revokedBy', 'name email')
      .populate('busId', 'busNumber registrationNumber')
      .lean(),
    BusLocation.find({ eventId }).lean(),
  ]);

  const assignmentByBus = new Map(assignments.map((a) => [String(a.busId), a]));
  const permissionByBusVol = new Map(
    permissions.map((p) => [`${p.busId?._id || p.busId}_${p.volunteerId?._id || p.volunteerId}`, p])
  );
  const locationByBus = new Map(locations.map((l) => [String(l.busId), l]));

  const nowMs = Date.now();
  const windowCheck = isWithinTrackingWindow(transport, event);

  const enrichedBuses = buses.map((bus) => {
    const busIdStr = String(bus._id);
    const assignment = assignmentByBus.get(busIdStr) || null;
    const volunteerIdStr = assignment?.volunteerId?._id ? String(assignment.volunteerId._id) : null;
    const permission = volunteerIdStr
      ? permissionByBusVol.get(`${busIdStr}_${volunteerIdStr}`) || null
      : null;

    const cached = liveBusCache.get(busIdStr);
    const dbLoc = locationByBus.get(busIdStr);
    const mergedLoc =
      cached && (!dbLoc || new Date(cached.lastUpdatedAt) >= new Date(dbLoc.lastUpdatedAt))
        ? cached
        : dbLoc;

    let effectiveStatus = bus.trackingStatus;
    const lastUpdMs = mergedLoc?.lastUpdatedAt ? new Date(mergedLoc.lastUpdatedAt).getTime() : 0;
    const isStale = effectiveStatus === 'active' && lastUpdMs > 0 && nowMs - lastUpdMs > STALE_THRESHOLD_MS;
    if (isStale) {
      effectiveStatus = 'offline';
    }
    if (!windowCheck.allowed && (effectiveStatus === 'active' || effectiveStatus === 'paused')) {
      effectiveStatus = 'stopped';
    }

    return {
      ...bus,
      trackingStatus: effectiveStatus,
      isStale,
      assignment,
      assignedVolunteer: assignment?.volunteerId || null,
      permission,
      liveLocation: mergedLoc
        ? {
            latitude: mergedLoc.latitude,
            longitude: mergedLoc.longitude,
            accuracy: mergedLoc.accuracy,
            speed: mergedLoc.speed,
            heading: mergedLoc.heading,
            remainingDistanceKm: mergedLoc.remainingDistanceKm,
            etaMinutes: mergedLoc.etaMinutes,
            etaText: mergedLoc.etaText,
            gpsTimestamp: mergedLoc.gpsTimestamp,
            lastUpdatedAt: mergedLoc.lastUpdatedAt,
            recentTrail: mergedLoc.recentTrail || [],
          }
        : null,
    };
  });

  const summary = {
    totalBuses: enrichedBuses.length,
    activeBuses: enrichedBuses.filter((b) => b.trackingStatus === 'active').length,
    notStartedBuses: enrichedBuses.filter((b) => b.trackingStatus === 'not_started').length,
    offlineBuses: enrichedBuses.filter((b) => b.trackingStatus === 'offline').length,
    arrivedBuses: enrichedBuses.filter((b) => b.trackingStatus === 'arrived').length,
    assignedVolunteers: assignments.length,
    grantedPermissions: permissions.filter((p) => p.canTrackGPS && p.permissionStatus === 'granted').length,
  };

  return {
    event,
    transport,
    windowStatus: windowCheck,
    buses: enrichedBuses,
    assignments,
    permissions,
    summary,
  };
}

function clearLiveBusCache(busId) {
  liveBusCache.delete(String(busId));
}

module.exports = {
  liveBusCache,
  STALE_THRESHOLD_MS,
  pickBusColor,
  haversineDistanceKm,
  validateCoordinates,
  computeEtaAndDistance,
  isWithinTrackingWindow,
  getUserTransportRole,
  ensureEventTransport,
  authorizeGpsSender,
  processLocationUpdate,
  buildEventTransportOverview,
  clearLiveBusCache,
};
