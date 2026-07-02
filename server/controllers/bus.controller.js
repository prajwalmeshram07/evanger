const BusTracking = require('../models/BusTracking');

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
// @access  Public/Private
exports.getBusLocations = async (req, res, next) => {
  try {
    const buses = await BusTracking.find({ eventId: req.params.eventId });
    res.status(200).json({ success: true, count: buses.length, data: buses });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
};
