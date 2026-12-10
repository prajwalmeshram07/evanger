const Event = require('../models/Event');
const EventTransport = require('../models/EventTransport');
const Bus = require('../models/Bus');
const BusAssignment = require('../models/BusAssignment');
const BusTrackingPermission = require('../models/BusTrackingPermission');
const BusLocation = require('../models/BusLocation');
const EventVolunteer = require('../models/EventVolunteer');
const Registration = require('../models/Registration');
const User = require('../models/User');
const { sendNotification } = require('../utils/notification.service');
const { syncCommunityMembers } = require('../utils/community.service');
const {
  pickBusColor,
  isWithinTrackingWindow,
  getUserTransportRole,
  ensureEventTransport,
  processLocationUpdate,
  buildEventTransportOverview,
  clearLiveBusCache,
} = require('../utils/transport.service');

async function verifyOrganizerForEvent(eventId, user) {
  const event = await Event.findById(eventId);
  if (!event) return { ok: false, status: 404, error: 'Event not found' };
  if (String(event.organizer) !== String(user.id) && user.role !== 'admin') {
    return { ok: false, status: 403, error: 'Only the event organizer or admin can perform this action' };
  }
  return { ok: true, event };
}

// @desc    Get full transport overview for an event (authorized participants/volunteers/organizer/admin)
// @route   GET /api/transport/event/:eventId
// @access  Private
exports.getEventTransport = async (req, res) => {
  try {
    const { eventId } = req.params;
    const role = await getUserTransportRole(eventId, req.user.id, req.user.role);
    if (!role) {
      return res.status(403).json({
        success: false,
        error: 'Access denied: register for this event or be assigned as staff to view live transport.',
      });
    }

    if (role === 'organizer' || role === 'admin') {
      await ensureEventTransport(eventId, req.user.id);
    }

    const overview = await buildEventTransportOverview(eventId);
    if (!overview) {
      return res.status(404).json({ success: false, error: 'Event not found' });
    }

    // Students receive read-only sanitized view (no private volunteer emails/permission audit lists)
    if (role === 'student') {
      overview.permissions = [];
      overview.assignments = [];
      overview.buses = overview.buses.map((b) => ({
        _id: b._id,
        eventId: b.eventId,
        busNumber: b.busNumber,
        registrationNumber: b.registrationNumber,
        busName: b.busName,
        capacity: b.capacity,
        passengerCount: b.passengerCount,
        pickupLocation: b.pickupLocation,
        waypoints: b.waypoints,
        destinationLocation: b.destinationLocation,
        driverName: b.driverName,
        driverPhone: b.driverPhone,
        markerColor: b.markerColor,
        trackingStatus: b.trackingStatus,
        isStale: b.isStale,
        assignedVolunteer: b.assignedVolunteer
          ? { _id: b.assignedVolunteer._id, name: b.assignedVolunteer.name }
          : null,
        liveLocation: b.liveLocation,
      }));
    }

    res.status(200).json({ success: true, userTransportRole: role, data: overview });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
};

// @desc    Configure Event Transport settings (destination, pickup points, tracking window, close session)
// @route   PUT /api/transport/event/:eventId/config
// @access  Private (Organizer/Admin)
exports.updateEventTransportConfig = async (req, res) => {
  try {
    const { eventId } = req.params;
    const auth = await verifyOrganizerForEvent(eventId, req.user);
    if (!auth.ok) return res.status(auth.status).json({ success: false, error: auth.error });

    const transport = await ensureEventTransport(eventId, req.user.id);
    const {
      destinationName,
      destinationAddress,
      destinationLat,
      destinationLng,
      pickupPoints,
      trackingWindowStart,
      trackingWindowEnd,
      isSessionClosed,
      notes,
    } = req.body;

    if (destinationName !== undefined) transport.destinationName = destinationName;
    if (destinationAddress !== undefined) transport.destinationAddress = destinationAddress;
    if (destinationLat !== undefined) {
      transport.destinationLat = destinationLat === null || destinationLat === '' ? null : Number(destinationLat);
    }
    if (destinationLng !== undefined) {
      transport.destinationLng = destinationLng === null || destinationLng === '' ? null : Number(destinationLng);
    }
    if (Array.isArray(pickupPoints)) {
      transport.pickupPoints = pickupPoints;
    }
    if (trackingWindowStart !== undefined) {
      transport.trackingWindowStart = trackingWindowStart ? new Date(trackingWindowStart) : null;
    }
    if (trackingWindowEnd !== undefined) {
      transport.trackingWindowEnd = trackingWindowEnd ? new Date(trackingWindowEnd) : null;
    }
    if (notes !== undefined) transport.notes = notes;

    const wasClosed = transport.isSessionClosed;
    if (typeof isSessionClosed === 'boolean') {
      transport.isSessionClosed = isSessionClosed;
      if (isSessionClosed) {
        transport.closedAt = new Date();
        transport.closedBy = req.user.id;
      } else {
        transport.closedAt = null;
        transport.closedBy = null;
      }
    }

    await transport.save();

    const io = req.app.get('io');
    const windowCheck = isWithinTrackingWindow(transport, auth.event);

    // If window was just closed, immediately stop all active buses for this event
    if (!windowCheck.allowed || (!wasClosed && transport.isSessionClosed)) {
      const activeBuses = await Bus.find({
        eventId,
        trackingStatus: { $in: ['active', 'paused', 'offline'] },
      });
      if (activeBuses.length > 0) {
        await Bus.updateMany(
          { eventId, trackingStatus: { $in: ['active', 'paused', 'offline'] } },
          { $set: { trackingStatus: 'stopped', isTrackingEnabled: false, trackingStoppedAt: new Date() } }
        );
        if (io) {
          io.to(`event_transport_${eventId}`).emit('transport:window_closed', {
            eventId,
            reason: windowCheck.reason,
          });
          activeBuses.forEach((b) => {
            io.to(`bus_${b._id}`).emit('bus:tracking_stopped', {
              eventId,
              busId: String(b._id),
              reason: windowCheck.reason,
            });
          });
        }
      }
    } else if (io) {
      io.to(`event_transport_${eventId}`).emit('transport:config_updated', {
        eventId,
        transport,
        windowStatus: windowCheck,
      });
    }

    const overview = await buildEventTransportOverview(eventId);
    res.status(200).json({ success: true, data: overview });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
};

// @desc    Create a bus for an event
// @route   POST /api/transport/event/:eventId/buses
// @access  Private (Organizer/Admin)
exports.createBus = async (req, res) => {
  try {
    const { eventId } = req.params;
    const auth = await verifyOrganizerForEvent(eventId, req.user);
    if (!auth.ok) return res.status(auth.status).json({ success: false, error: auth.error });

    const transport = await ensureEventTransport(eventId, req.user.id);
    const existingCount = await Bus.countDocuments({ eventId });

    const {
      busNumber,
      registrationNumber,
      busName,
      capacity,
      passengerCount,
      pickupLocation,
      waypoints,
      destinationLocation,
      driverName,
      driverPhone,
      markerColor,
    } = req.body;

    if (!busNumber || !registrationNumber) {
      return res.status(400).json({
        success: false,
        error: 'Bus number and registration number are required',
      });
    }

    const bus = await Bus.create({
      eventId,
      busNumber: busNumber.trim(),
      registrationNumber: registrationNumber.trim().toUpperCase(),
      busName: busName?.trim() || '',
      capacity: Number(capacity) || 40,
      passengerCount: Number(passengerCount) || 0,
      pickupLocation: pickupLocation || {},
      waypoints: Array.isArray(waypoints) ? waypoints : [],
      destinationLocation:
        destinationLocation && destinationLocation.name
          ? destinationLocation
          : {
              name: transport?.destinationName || auth.event.venue,
              address: transport?.destinationAddress || '',
              latitude: transport?.destinationLat ?? null,
              longitude: transport?.destinationLng ?? null,
            },
      driverName: driverName?.trim() || '',
      driverPhone: driverPhone?.trim() || '',
      markerColor: markerColor || pickBusColor(existingCount),
      createdBy: req.user.id,
    });

    const io = req.app.get('io');
    if (io) {
      io.to(`event_transport_${eventId}`).emit('transport:fleet_updated', { eventId });
    }

    res.status(201).json({ success: true, data: bus });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(400).json({
        success: false,
        error: 'A bus with this bus number already exists for this event',
      });
    }
    res.status(400).json({ success: false, error: err.message });
  }
};

// @desc    Update bus details
// @route   PUT /api/transport/buses/:busId
// @access  Private (Organizer/Admin)
exports.updateBus = async (req, res) => {
  try {
    const bus = await Bus.findById(req.params.busId);
    if (!bus) return res.status(404).json({ success: false, error: 'Bus not found' });

    const auth = await verifyOrganizerForEvent(bus.eventId, req.user);
    if (!auth.ok) return res.status(auth.status).json({ success: false, error: auth.error });

    const allowedFields = [
      'busNumber',
      'registrationNumber',
      'busName',
      'capacity',
      'passengerCount',
      'pickupLocation',
      'waypoints',
      'destinationLocation',
      'driverName',
      'driverPhone',
      'markerColor',
    ];

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        bus[field] =
          field === 'registrationNumber'
            ? String(req.body[field]).trim().toUpperCase()
            : req.body[field];
      }
    });

    await bus.save();

    const io = req.app.get('io');
    if (io) {
      io.to(`event_transport_${bus.eventId}`).emit('transport:fleet_updated', {
        eventId: String(bus.eventId),
        busId: String(bus._id),
      });
    }

    res.status(200).json({ success: true, data: bus });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
};

// @desc    Remove a bus and its assignments/permissions/location
// @route   DELETE /api/transport/buses/:busId
// @access  Private (Organizer/Admin)
exports.deleteBus = async (req, res) => {
  try {
    const bus = await Bus.findById(req.params.busId);
    if (!bus) return res.status(404).json({ success: false, error: 'Bus not found' });

    const auth = await verifyOrganizerForEvent(bus.eventId, req.user);
    if (!auth.ok) return res.status(auth.status).json({ success: false, error: auth.error });

    const eventId = String(bus.eventId);
    const busId = String(bus._id);

    await Promise.all([
      BusAssignment.deleteMany({ busId: bus._id }),
      BusTrackingPermission.deleteMany({ busId: bus._id }),
      BusLocation.deleteMany({ busId: bus._id }),
      bus.deleteOne(),
    ]);
    clearLiveBusCache(busId);

    const io = req.app.get('io');
    if (io) {
      io.to(`event_transport_${eventId}`).emit('transport:fleet_updated', { eventId, deletedBusId: busId });
      io.to(`bus_${busId}`).emit('bus:tracking_stopped', {
        eventId,
        busId,
        reason: 'Bus removed by organizer',
      });
    }

    res.status(200).json({ success: true, data: {} });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
};

// @desc    Assign a volunteer to a bus (creates BusAssignment + pending BusTrackingPermission)
// @route   POST /api/transport/buses/:busId/assign-volunteer
// @access  Private (Organizer/Admin)
exports.assignVolunteerToBus = async (req, res) => {
  try {
    const { volunteerId, email, grantPermissionNow = false, notes = '' } = req.body;
    const bus = await Bus.findById(req.params.busId);
    if (!bus) return res.status(404).json({ success: false, error: 'Bus not found' });

    const auth = await verifyOrganizerForEvent(bus.eventId, req.user);
    if (!auth.ok) return res.status(auth.status).json({ success: false, error: auth.error });

    let volunteerUser = null;
    if (volunteerId) {
      volunteerUser = await User.findById(volunteerId);
    } else if (email) {
      volunteerUser = await User.findOne({ email: String(email).trim().toLowerCase() });
    }

    if (!volunteerUser || volunteerUser.role !== 'student') {
      return res.status(400).json({
        success: false,
        error: 'Only registered student accounts can be assigned as bus volunteers',
      });
    }

    // Check if volunteer is already assigned to another bus in this event
    const existingOtherBus = await BusAssignment.findOne({
      eventId: bus.eventId,
      volunteerId: volunteerUser._id,
      status: 'assigned',
      busId: { $ne: bus._id },
    });
    if (existingOtherBus) {
      return res.status(400).json({
        success: false,
        error: 'This volunteer is already assigned to another bus in this event. Unassign them first.',
      });
    }

    // Unassign any previous volunteer on this specific bus cleanly
    const previousAssignment = await BusAssignment.findOne({
      busId: bus._id,
      status: 'assigned',
    });
    const io = req.app.get('io');

    if (previousAssignment && String(previousAssignment.volunteerId) !== String(volunteerUser._id)) {
      previousAssignment.status = 'unassigned';
      previousAssignment.unassignedAt = new Date();
      await previousAssignment.save();

      await BusTrackingPermission.findOneAndUpdate(
        { busId: bus._id, volunteerId: previousAssignment.volunteerId },
        {
          $set: {
            canTrackGPS: false,
            permissionStatus: 'revoked',
            revokedBy: req.user.id,
            revokedAt: new Date(),
            revokeReason: 'Reassigned to another volunteer',
          },
        }
      );

      if (bus.isTrackingEnabled) {
        bus.isTrackingEnabled = false;
        bus.trackingStatus = 'stopped';
        bus.trackingStoppedAt = new Date();
        await bus.save();
      }

      if (io) {
        io.to(String(previousAssignment.volunteerId)).emit('transport:permission_revoked', {
          eventId: String(bus.eventId),
          busId: String(bus._id),
          reason: 'You were unassigned from this bus',
        });
      }
    }

    let assignment = await BusAssignment.findOne({
      busId: bus._id,
      volunteerId: volunteerUser._id,
      status: 'assigned',
    });

    if (!assignment) {
      assignment = await BusAssignment.create({
        eventId: bus.eventId,
        busId: bus._id,
        volunteerId: volunteerUser._id,
        assignedBy: req.user.id,
        status: 'assigned',
        notes,
      });
    }

    // Ensure EventVolunteer record exists so VolunteerDashboard & Community Chat integrate seamlessly
    const existingEventVol = await EventVolunteer.findOne({
      eventId: bus.eventId,
      userId: volunteerUser._id,
    });
    if (!existingEventVol) {
      await EventVolunteer.create({
        eventId: bus.eventId,
        userId: volunteerUser._id,
        assignedBy: req.user.id,
        volunteerRole: 'Hospitality Volunteer',
        teamName: `Bus ${bus.busNumber} Transport`,
        permissions: {
          canScanQR: true,
          canViewParticipants: true,
          canAccessVolunteerChat: true,
        },
      });
      await syncCommunityMembers(bus.eventId, io).catch(() => {});
    }

    // Create or update BusTrackingPermission — NEVER grant implicitly unless explicitly requested by organizer
    const permUpdate = grantPermissionNow
      ? {
          assignmentId: assignment._id,
          canTrackGPS: true,
          permissionStatus: 'granted',
          grantedBy: req.user.id,
          grantedAt: new Date(),
          revokedBy: null,
          revokedAt: null,
          revokeReason: '',
        }
      : {
          assignmentId: assignment._id,
          canTrackGPS: false,
          permissionStatus: 'pending',
          grantedBy: null,
          grantedAt: null,
        };

    const permission = await BusTrackingPermission.findOneAndUpdate(
      { busId: bus._id, volunteerId: volunteerUser._id },
      {
        $set: {
          eventId: bus.eventId,
          busId: bus._id,
          volunteerId: volunteerUser._id,
          ...permUpdate,
        },
      },
      { upsert: true, returnDocument: 'after' }
    );

    await sendNotification(io, {
      recipientId: volunteerUser._id,
      senderId: req.user.id,
      eventId: bus.eventId,
      title: '🚌 Bus Transport Assignment',
      message: `You have been assigned to Bus ${bus.busNumber} (${bus.registrationNumber}) for ${auth.event.title}.${grantPermissionNow ? ' GPS tracking permission has been granted.' : ' Awaiting organizer GPS tracking approval.'}`,
      type: 'bus_update',
      priority: 'high',
      actionUrl: `/volunteer/events/${bus.eventId}`,
    });

    if (io) {
      io.to(`event_transport_${bus.eventId}`).emit('transport:fleet_updated', {
        eventId: String(bus.eventId),
        busId: String(bus._id),
      });
      io.to(String(volunteerUser._id)).emit('transport:assignment_updated', {
        eventId: String(bus.eventId),
        busId: String(bus._id),
      });
    }

    res.status(200).json({ success: true, data: { assignment, permission } });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
};

// @desc    Unassign volunteer from a bus
// @route   DELETE /api/transport/assignments/:assignmentId
// @access  Private (Organizer/Admin)
exports.unassignVolunteer = async (req, res) => {
  try {
    const assignment = await BusAssignment.findById(req.params.assignmentId);
    if (!assignment) return res.status(404).json({ success: false, error: 'Assignment not found' });

    const auth = await verifyOrganizerForEvent(assignment.eventId, req.user);
    if (!auth.ok) return res.status(auth.status).json({ success: false, error: auth.error });

    assignment.status = 'unassigned';
    assignment.unassignedAt = new Date();
    await assignment.save();

    await BusTrackingPermission.findOneAndUpdate(
      { busId: assignment.busId, volunteerId: assignment.volunteerId },
      {
        $set: {
          canTrackGPS: false,
          permissionStatus: 'revoked',
          revokedBy: req.user.id,
          revokedAt: new Date(),
          revokeReason: 'Volunteer unassigned from bus',
        },
      }
    );

    await Bus.findByIdAndUpdate(assignment.busId, {
      $set: { isTrackingEnabled: false, trackingStatus: 'stopped', trackingStoppedAt: new Date() },
    });

    const io = req.app.get('io');
    if (io) {
      io.to(String(assignment.volunteerId)).emit('transport:permission_revoked', {
        eventId: String(assignment.eventId),
        busId: String(assignment.busId),
        reason: 'Your bus assignment was removed by the organizer',
      });
      io.to(`bus_${assignment.busId}`).emit('bus:tracking_stopped', {
        eventId: String(assignment.eventId),
        busId: String(assignment.busId),
        reason: 'Assigned volunteer removed',
      });
      io.to(`event_transport_${assignment.eventId}`).emit('transport:fleet_updated', {
        eventId: String(assignment.eventId),
      });
    }

    res.status(200).json({ success: true, data: {} });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
};

// @desc    Grant GPS tracking permission to an assigned volunteer
// @route   PUT /api/transport/permissions/:permissionId/grant
// @access  Private (Organizer/Admin)
exports.grantTrackingPermission = async (req, res) => {
  try {
    const permission = await BusTrackingPermission.findById(req.params.permissionId);
    if (!permission) return res.status(404).json({ success: false, error: 'Permission record not found' });

    const auth = await verifyOrganizerForEvent(permission.eventId, req.user);
    if (!auth.ok) return res.status(auth.status).json({ success: false, error: auth.error });

    const activeAssignment = await BusAssignment.findOne({
      busId: permission.busId,
      volunteerId: permission.volunteerId,
      status: 'assigned',
    });
    if (!activeAssignment) {
      return res.status(400).json({
        success: false,
        error: 'Volunteer is no longer actively assigned to this bus',
      });
    }

    permission.canTrackGPS = true;
    permission.permissionStatus = 'granted';
    permission.grantedBy = req.user.id;
    permission.grantedAt = new Date();
    permission.revokedBy = null;
    permission.revokedAt = null;
    permission.revokeReason = '';
    await permission.save();

    const populated = await BusTrackingPermission.findById(permission._id)
      .populate('volunteerId', 'name email')
      .populate('grantedBy', 'name email')
      .populate('busId', 'busNumber registrationNumber');

    const io = req.app.get('io');
    await sendNotification(io, {
      recipientId: permission.volunteerId,
      senderId: req.user.id,
      eventId: permission.eventId,
      title: '📍 GPS Tracking Permission Granted',
      message: `You are now authorized to share live GPS for Bus ${populated.busId?.busNumber || ''} (${auth.event.title}).`,
      type: 'bus_update',
      priority: 'high',
      actionUrl: `/volunteer/events/${permission.eventId}`,
    });

    if (io) {
      io.to(String(permission.volunteerId)).emit('transport:permission_granted', {
        eventId: String(permission.eventId),
        busId: String(permission.busId),
        permission: populated,
      });
      io.to(`event_transport_${permission.eventId}`).emit('transport:fleet_updated', {
        eventId: String(permission.eventId),
        busId: String(permission.busId),
      });
    }

    res.status(200).json({ success: true, data: populated });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
};

// @desc    Revoke GPS tracking permission (immediately stops active tracking!)
// @route   PUT /api/transport/permissions/:permissionId/revoke
// @access  Private (Organizer/Admin)
exports.revokeTrackingPermission = async (req, res) => {
  try {
    const permission = await BusTrackingPermission.findById(req.params.permissionId);
    if (!permission) return res.status(404).json({ success: false, error: 'Permission record not found' });

    const auth = await verifyOrganizerForEvent(permission.eventId, req.user);
    if (!auth.ok) return res.status(auth.status).json({ success: false, error: auth.error });

    permission.canTrackGPS = false;
    permission.permissionStatus = 'revoked';
    permission.revokedBy = req.user.id;
    permission.revokedAt = new Date();
    permission.revokeReason = req.body?.reason || 'Revoked by organizer';
    await permission.save();

    // Immediately stop the bus's active tracking session
    await Bus.findByIdAndUpdate(permission.busId, {
      $set: {
        isTrackingEnabled: false,
        trackingStatus: 'stopped',
        trackingStoppedAt: new Date(),
      },
    });

    const populated = await BusTrackingPermission.findById(permission._id)
      .populate('volunteerId', 'name email')
      .populate('grantedBy', 'name email')
      .populate('revokedBy', 'name email')
      .populate('busId', 'busNumber registrationNumber');

    const io = req.app.get('io');
    await sendNotification(io, {
      recipientId: permission.volunteerId,
      senderId: req.user.id,
      eventId: permission.eventId,
      title: '⛔ GPS Tracking Permission Revoked',
      message: `Your GPS sharing permission for Bus ${populated.busId?.busNumber || ''} has been revoked.`,
      type: 'bus_update',
      priority: 'high',
      actionUrl: `/volunteer/events/${permission.eventId}`,
    });

    if (io) {
      const payload = {
        eventId: String(permission.eventId),
        busId: String(permission.busId),
        reason: permission.revokeReason,
        permission: populated,
      };
      io.to(String(permission.volunteerId)).emit('transport:permission_revoked', payload);
      io.to(`bus_${permission.busId}`).emit('bus:tracking_stopped', payload);
      io.to(`event_transport_${permission.eventId}`).emit('transport:fleet_updated', {
        eventId: String(permission.eventId),
        busId: String(permission.busId),
      });
    }

    res.status(200).json({ success: true, data: populated });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
};

// @desc    Start live GPS tracking for a bus (Organizer or Permitted Volunteer)
// @route   POST /api/transport/buses/:busId/start-tracking
// @access  Private (Organizer/Admin or Permitted Assigned Volunteer)
exports.startTracking = async (req, res) => {
  try {
    const bus = await Bus.findById(req.params.busId);
    if (!bus) return res.status(404).json({ success: false, error: 'Bus not found' });

    const event = await Event.findById(bus.eventId);
    if (!event) return res.status(404).json({ success: false, error: 'Event not found' });

    const eventTransport = await EventTransport.findOne({ eventId: bus.eventId });
    const windowCheck = isWithinTrackingWindow(eventTransport, event);
    if (!windowCheck.allowed) {
      return res.status(403).json({ success: false, error: windowCheck.reason });
    }

    const isOrganizer = String(event.organizer) === String(req.user.id) || req.user.role === 'admin';
    if (!isOrganizer) {
      const assignment = await BusAssignment.findOne({
        busId: bus._id,
        volunteerId: req.user.id,
        status: 'assigned',
      });
      if (!assignment) {
        return res.status(403).json({ success: false, error: 'You are not assigned to this bus' });
      }
      const perm = await BusTrackingPermission.findOne({
        busId: bus._id,
        volunteerId: req.user.id,
      });
      if (!perm || !perm.canTrackGPS || perm.permissionStatus !== 'granted') {
        return res.status(403).json({
          success: false,
          error: 'GPS tracking permission has not been granted by the organizer.',
        });
      }
    }

    bus.isTrackingEnabled = true;
    bus.trackingStatus = 'active';
    bus.trackingStartedAt = new Date();
    bus.trackingStoppedAt = null;
    bus.startedBy = req.user.id;
    await bus.save();

    const io = req.app.get('io');
    if (io) {
      io.to(`event_transport_${bus.eventId}`).emit('bus:tracking_started', {
        eventId: String(bus.eventId),
        busId: String(bus._id),
        busNumber: bus.busNumber,
        startedBy: req.user.id,
      });
      io.to(`bus_${bus._id}`).emit('bus:tracking_started', {
        eventId: String(bus.eventId),
        busId: String(bus._id),
      });
    }

    res.status(200).json({ success: true, data: bus });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
};

// @desc    Stop live GPS tracking for a bus (Organizer or Assigned Volunteer)
// @route   POST /api/transport/buses/:busId/stop-tracking
// @access  Private (Organizer/Admin or Assigned Volunteer)
exports.stopTracking = async (req, res) => {
  try {
    const bus = await Bus.findById(req.params.busId);
    if (!bus) return res.status(404).json({ success: false, error: 'Bus not found' });

    const event = await Event.findById(bus.eventId);
    if (!event) return res.status(404).json({ success: false, error: 'Event not found' });

    const isOrganizer = String(event.organizer) === String(req.user.id) || req.user.role === 'admin';
    if (!isOrganizer) {
      const assignment = await BusAssignment.findOne({
        busId: bus._id,
        volunteerId: req.user.id,
        status: 'assigned',
      });
      if (!assignment) {
        return res.status(403).json({ success: false, error: 'Not authorized to stop tracking for this bus' });
      }
    }

    bus.isTrackingEnabled = false;
    bus.trackingStatus = req.body?.markArrived ? 'arrived' : 'stopped';
    bus.trackingStoppedAt = new Date();
    await bus.save();

    const io = req.app.get('io');
    if (io) {
      const payload = {
        eventId: String(bus.eventId),
        busId: String(bus._id),
        trackingStatus: bus.trackingStatus,
        reason: req.body?.markArrived ? 'Bus arrived at destination' : 'Tracking stopped',
      };
      io.to(`event_transport_${bus.eventId}`).emit('bus:tracking_stopped', payload);
      io.to(`bus_${bus._id}`).emit('bus:tracking_stopped', payload);
    }

    res.status(200).json({ success: true, data: bus });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
};

// @desc    REST endpoint to submit GPS coordinates (enforces exact same strict server checks as Socket.IO)
// @route   POST /api/transport/buses/:busId/location
// @access  Private (Permitted Assigned Volunteer or Organizer)
exports.postBusLocation = async (req, res) => {
  try {
    const result = await processLocationUpdate({
      busId: req.params.busId,
      userId: req.user.id,
      userRole: req.user.role,
      payload: req.body,
      io: req.app.get('io'),
    });

    if (!result.success) {
      const status = ['UNAUTHORIZED', 'NOT_ASSIGNED', 'PERMISSION_REVOKED', 'WINDOW_CLOSED'].includes(result.code)
        ? 403
        : 400;
      return res.status(status).json({ success: false, code: result.code, error: result.error });
    }

    res.status(200).json({ success: true, data: result.data });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
};

// @desc    Get all bus assignments + permissions for the logged-in volunteer
// @route   GET /api/transport/volunteer/me
// @access  Private (Student Volunteer)
exports.getMyBusAssignments = async (req, res) => {
  try {
    const { eventId } = req.query;
    const query = { volunteerId: req.user.id, status: 'assigned' };
    if (eventId) query.eventId = eventId;

    const assignments = await BusAssignment.find(query)
      .populate('eventId', 'title date time venue status')
      .populate('busId')
      .populate('assignedBy', 'name email')
      .sort('-assignedAt')
      .lean();

    const enriched = await Promise.all(
      assignments.map(async (asg) => {
        if (!asg.busId || !asg.eventId) return null;
        const [permission, transport, location] = await Promise.all([
          BusTrackingPermission.findOne({
            busId: asg.busId._id,
            volunteerId: req.user.id,
          })
            .populate('grantedBy', 'name email')
            .populate('revokedBy', 'name email')
            .lean(),
          EventTransport.findOne({ eventId: asg.eventId._id }).lean(),
          BusLocation.findOne({ busId: asg.busId._id }).lean(),
        ]);

        const windowStatus = isWithinTrackingWindow(transport, asg.eventId);

        return {
          ...asg,
          permission,
          transport,
          windowStatus,
          lastLocation: location || null,
        };
      })
    );

    const validItems = enriched.filter(Boolean);
    res.status(200).json({ success: true, count: validItems.length, data: validItems });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
};

// @desc    Get all registered events + transport summary for the logged-in student (MY TRANSPORT)
// @route   GET /api/transport/student/me
// @access  Private (Student)
exports.getMyStudentTransport = async (req, res) => {
  try {
    const registrations = await Registration.find({
      student: req.user.id,
      registrationStatus: 'registered',
    })
      .populate('event', 'title date time venue category bannerImage status')
      .sort('-createdAt')
      .lean();

    const validRegs = registrations.filter((r) => r.event && r.event.status !== 'rejected');

    const items = await Promise.all(
      validRegs.map(async (reg) => {
        const overview = await buildEventTransportOverview(reg.event._id);
        return {
          registrationId: reg._id,
          ticketNumber: reg.ticketNumber,
          event: overview?.event || reg.event,
          transport: overview?.transport || null,
          windowStatus: overview?.windowStatus || { allowed: false, windowStatus: 'closed' },
          summary: overview?.summary || { totalBuses: 0, activeBuses: 0 },
          buses: (overview?.buses || []).map((b) => ({
            _id: b._id,
            eventId: b.eventId,
            busNumber: b.busNumber,
            registrationNumber: b.registrationNumber,
            busName: b.busName,
            capacity: b.capacity,
            passengerCount: b.passengerCount,
            pickupLocation: b.pickupLocation,
            waypoints: b.waypoints,
            destinationLocation: b.destinationLocation,
            driverName: b.driverName,
            driverPhone: b.driverPhone,
            markerColor: b.markerColor,
            trackingStatus: b.trackingStatus,
            isStale: b.isStale,
            assignedVolunteer: b.assignedVolunteer
              ? { _id: b.assignedVolunteer._id, name: b.assignedVolunteer.name }
              : null,
            liveLocation: b.liveLocation,
          })),
        };
      })
    );

    res.status(200).json({ success: true, count: items.length, data: items });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
};

// @desc    Get summary transport KPIs across all events for the organizer
// @route   GET /api/transport/organizer/summary
// @access  Private (Organizer/Admin)
exports.getOrganizerTransportSummary = async (req, res) => {
  try {
    const eventQuery =
      req.user.role === 'admin'
        ? { status: { $in: ['accepted', 'ended'] } }
        : { organizer: req.user.id, status: { $in: ['accepted', 'ended'] } };

    const events = await Event.find(eventQuery)
      .select('title date time venue status')
      .sort('-date')
      .lean();

    const eventIds = events.map((e) => e._id);
    const [buses, assignments, permissions] = await Promise.all([
      Bus.find({ eventId: { $in: eventIds } }).lean(),
      BusAssignment.find({ eventId: { $in: eventIds }, status: 'assigned' }).lean(),
      BusTrackingPermission.find({ eventId: { $in: eventIds }, canTrackGPS: true, permissionStatus: 'granted' }).lean(),
    ]);

    res.status(200).json({
      success: true,
      data: {
        events,
        totalBuses: buses.length,
        activeBuses: buses.filter((b) => b.trackingStatus === 'active').length,
        notStartedBuses: buses.filter((b) => b.trackingStatus === 'not_started').length,
        assignedVolunteers: assignments.length,
        grantedPermissions: permissions.length,
      },
    });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
};
