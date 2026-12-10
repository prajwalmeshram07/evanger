const BusTracking = require('../models/BusTracking');
const { getUserTransportRole, buildEventTransportOverview } = require('../utils/transport.service');

// @desc    Update bus location
// @route   POST /api/bus/update-location
// @access  Private (Organizer)
exports.updateBusLocation = async (req, res, next) => {
  try {
    const { eventId, busNumber, driverName, driverPhone, latitude, longitude, eta, startPoint, endPoint, timing } = req.body;
    
    let bus = await BusTracking.findOne({ eventId, busNumber });
    
    if (bus) {
      bus.latitude = latitude;
      bus.longitude = longitude;
      bus.eta = eta;
      if(driverName) bus.driverName = driverName;
      if(driverPhone) bus.driverPhone = driverPhone;
      if(startPoint) bus.startPoint = startPoint;
      if(endPoint) bus.endPoint = endPoint;
      if(timing) bus.timing = timing;
      await bus.save();
    } else {
      bus = await BusTracking.create(req.body);
    }

    res.status(200).json({ success: true, data: bus });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
};

// @desc    Get bus locations for event
// @route   GET /api/bus/:eventId
// @access  Private (Authorized Event Participants / Volunteers / Organizer / Admin)
exports.getBusLocations = async (req, res, next) => {
  try {
    const role = await getUserTransportRole(req.params.eventId, req.user.id, req.user.role);
    if (!role) {
      return res.status(403).json({ success: false, error: 'Access denied to event transport data' });
    }

    const overview = await buildEventTransportOverview(req.params.eventId);
    if (overview && overview.buses.length > 0) {
      const normalized = overview.buses.map((b) => ({
        _id: b._id,
        eventId: b.eventId,
        busNumber: b.busNumber,
        registrationNumber: b.registrationNumber,
        driverName: b.driverName,
        driverPhone: b.driverPhone,
        latitude: b.liveLocation?.latitude ?? b.pickupLocation?.latitude ?? null,
        longitude: b.liveLocation?.longitude ?? b.pickupLocation?.longitude ?? null,
        eta: b.liveLocation?.etaText || (b.trackingStatus === 'not_started' ? 'Not Started' : 'Live'),
        startPoint: b.pickupLocation?.name || 'Pickup Point',
        endPoint: b.destinationLocation?.name || overview.transport?.destinationName || overview.event?.venue,
        timing: b.pickupLocation?.scheduledTime || '',
        trackingStatus: b.trackingStatus,
      }));
      return res.status(200).json({ success: true, count: normalized.length, data: normalized });
    }

    const buses = await BusTracking.find({ eventId: req.params.eventId });
    res.status(200).json({ success: true, count: buses.length, data: buses });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
};
