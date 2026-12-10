const Bus = require('../models/Bus');
const BusAssignment = require('../models/BusAssignment');
const BusLocation = require('../models/BusLocation');
const Event = require('../models/Event');
const EventTransport = require('../models/EventTransport');
const {
  liveBusCache,
  STALE_THRESHOLD_MS,
  getUserTransportRole,
  isWithinTrackingWindow,
  processLocationUpdate,
} = require('../utils/transport.service');

let monitorTimer = null;

function initTransportSocket(io) {
  io.on('connection', (socket) => {
    if (socket.userId) {
      socket.join(String(socket.userId));
    }

    socket.on('transport:join_event', async ({ eventId } = {}) => {
      try {
        if (!socket.userId || !eventId) {
          socket.emit('transport:error', { message: 'Authentication and eventId required' });
          return;
        }
        const role = await getUserTransportRole(eventId, socket.userId);
        if (!role) {
          socket.emit('transport:error', {
            message: 'Access denied: you are not authorized to view transport for this event.',
          });
          return;
        }
        socket.join(`event_transport_${eventId}`);
        socket.emit('transport:joined', { eventId, role });
      } catch (err) {
        console.error('transport:join_event error:', err.message);
      }
    });

    socket.on('transport:leave_event', ({ eventId } = {}) => {
      if (eventId) {
        socket.leave(`event_transport_${eventId}`);
      }
    });

    socket.on('transport:join_bus', async ({ busId } = {}) => {
      try {
        if (!socket.userId || !busId) return;
        const bus = await Bus.findById(busId).select('eventId').lean();
        if (!bus) return;
        const role = await getUserTransportRole(bus.eventId, socket.userId);
        if (!role) {
          socket.emit('transport:error', { message: 'Access denied to this bus channel' });
          return;
        }
        socket.join(`bus_${busId}`);
      } catch (err) {
        console.error('transport:join_bus error:', err.message);
      }
    });

    socket.on('transport:leave_bus', ({ busId } = {}) => {
      if (busId) {
        socket.leave(`bus_${busId}`);
      }
    });

    socket.on('bus:location_update', async (payload = {}) => {
      try {
        if (!socket.userId) {
          socket.emit('transport:tracking_rejected', {
            busId: payload.busId,
            code: 'UNAUTHORIZED',
            error: 'Socket authentication required to transmit GPS coordinates',
          });
          return;
        }

        const result = await processLocationUpdate({
          busId: payload.busId,
          userId: socket.userId,
          payload,
          io,
        });

        if (!result.success) {
          socket.emit('transport:tracking_rejected', {
            busId: payload.busId,
            code: result.code,
            error: result.error,
          });
        }
      } catch (err) {
        console.error('bus:location_update error:', err.message);
        socket.emit('transport:tracking_rejected', {
          busId: payload?.busId,
          code: 'SERVER_ERROR',
          error: 'Failed to process GPS coordinate update',
        });
      }
    });

    socket.on('bus:stop_tracking', async ({ busId, markArrived = false } = {}) => {
      try {
        if (!socket.userId || !busId) return;
        const bus = await Bus.findById(busId);
        if (!bus) return;
        const event = await Event.findById(bus.eventId).select('organizer').lean();
        if (!event) return;

        const isOrganizer = String(event.organizer) === String(socket.userId);
        let isAssignedVol = false;
        if (!isOrganizer) {
          isAssignedVol = !!(await BusAssignment.exists({
            busId: bus._id,
            volunteerId: socket.userId,
            status: 'assigned',
          }));
        }

        if (!isOrganizer && !isAssignedVol) {
          socket.emit('transport:error', { message: 'Not authorized to stop tracking for this bus' });
          return;
        }

        bus.isTrackingEnabled = false;
        bus.trackingStatus = markArrived ? 'arrived' : 'stopped';
        bus.trackingStoppedAt = new Date();
        await bus.save();

        const stopPayload = {
          eventId: String(bus.eventId),
          busId: String(bus._id),
          trackingStatus: bus.trackingStatus,
          reason: markArrived ? 'Bus arrived at destination' : 'Tracking stopped',
        };
        io.to(`event_transport_${bus.eventId}`).emit('bus:tracking_stopped', stopPayload);
        io.to(`bus_${bus._id}`).emit('bus:tracking_stopped', stopPayload);
      } catch (err) {
        console.error('bus:stop_tracking error:', err.message);
      }
    });
  });

  // Periodic monitor: auto-close expired event tracking windows & detect stale/offline buses
  if (monitorTimer) clearInterval(monitorTimer);
  monitorTimer = setInterval(async () => {
    try {
      const activeBuses = await Bus.find({
        trackingStatus: { $in: ['active', 'paused'] },
      });
      if (activeBuses.length === 0) return;

      const eventIds = [...new Set(activeBuses.map((b) => String(b.eventId)))];
      const [events, transports, dbLocations] = await Promise.all([
        Event.find({ _id: { $in: eventIds } }).lean(),
        EventTransport.find({ eventId: { $in: eventIds } }).lean(),
        BusLocation.find({ busId: { $in: activeBuses.map((b) => b._id) } }).lean(),
      ]);

      const eventMap = new Map(events.map((e) => [String(e._id), e]));
      const transportMap = new Map(transports.map((t) => [String(t.eventId), t]));
      const locMap = new Map(dbLocations.map((l) => [String(l.busId), l]));
      const nowMs = Date.now();
      const closedEventsNotified = new Set();

      for (const bus of activeBuses) {
        const eventIdStr = String(bus.eventId);
        const busIdStr = String(bus._id);
        const ev = eventMap.get(eventIdStr);
        const tr = transportMap.get(eventIdStr);
        const windowCheck = isWithinTrackingWindow(tr, ev);

        if (!windowCheck.allowed) {
          bus.isTrackingEnabled = false;
          bus.trackingStatus = 'stopped';
          bus.trackingStoppedAt = new Date();
          await bus.save();

          if (!closedEventsNotified.has(eventIdStr)) {
            closedEventsNotified.add(eventIdStr);
            io.to(`event_transport_${eventIdStr}`).emit('transport:window_closed', {
              eventId: eventIdStr,
              reason: windowCheck.reason,
            });
          }
          io.to(`bus_${busIdStr}`).emit('bus:tracking_stopped', {
            eventId: eventIdStr,
            busId: busIdStr,
            reason: windowCheck.reason,
          });
          continue;
        }

        // Check for stale GPS signal
        if (bus.trackingStatus === 'active') {
          const cached = liveBusCache.get(busIdStr);
          const dbLoc = locMap.get(busIdStr);
          const lastIso = cached?.lastUpdatedAt || dbLoc?.lastUpdatedAt || bus.trackingStartedAt;
          const lastMs = lastIso ? new Date(lastIso).getTime() : 0;

          if (lastMs > 0 && nowMs - lastMs > STALE_THRESHOLD_MS) {
            bus.trackingStatus = 'offline';
            await bus.save();
            io.to(`event_transport_${eventIdStr}`).emit('bus:status_changed', {
              eventId: eventIdStr,
              busId: busIdStr,
              trackingStatus: 'offline',
              isStale: true,
              lastUpdatedAt: lastIso,
            });
          }
        }
      }
    } catch (err) {
      console.error('Transport monitor error:', err.message);
    }
  }, 20000);
  if (monitorTimer.unref) monitorTimer.unref();
}

module.exports = { initTransportSocket };
