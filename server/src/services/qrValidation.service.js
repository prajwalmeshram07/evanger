import Registration from '../models/Registration.js';
import Attendance from '../models/Attendance.js';

class QRValidationService {
  /**
   * Validates a scanned QR payload
   * @param {string} rawPayload 
   * @param {string} expectedEventId 
   * @returns {Promise<object>} Validation result
   */
  async validateTicket(rawPayload, expectedEventId) {
    let parsed;
    
    // 1. Attempt to parse JSON payload
    try {
      parsed = JSON.parse(rawPayload);
    } catch (err) {
      return {
        success: false,
        status: 'invalid_ticket',
        message: 'Invalid Ticket Format'
      };
    }

    const { registrationId, userId, eventId, ticketNumber } = parsed;

    // 2. Validate payload structure
    if (!registrationId || !userId || !eventId) {
      return {
        success: false,
        status: 'invalid_ticket',
        message: 'Invalid Ticket Payload'
      };
    }

    // 3. Find Registration
    const registration = await Registration.findById(registrationId)
      .populate('userId', 'name email collegeId department year phone emergencyContact photo')
      .populate('eventId', 'title date location capacity');

    if (!registration) {
      return {
        success: false,
        status: 'invalid_ticket',
        message: 'Registration record not found'
      };
    }

    // 4. Validate Event association
    if (registration.eventId._id.toString() !== expectedEventId.toString()) {
      return {
        success: false,
        status: 'event_mismatch',
        message: 'Ticket Not Registered For This Event',
        registration
      };
    }

    // 5. Check for Duplicate scan check-in
    if (registration.attendanceMarked) {
      // Find the successful attendance mark log
      const prevScan = await Attendance.findOne({
        registrationId,
        status: 'success'
      }).populate('scannedBy', 'name');

      return {
        success: false,
        status: 'duplicate',
        message: 'Ticket Already Checked In',
        checkedInAt: prevScan ? prevScan.scannedAt : registration.updatedAt,
        scannedBy: prevScan && prevScan.scannedBy ? prevScan.scannedBy.name : 'Unknown Organizer',
        registration
      };
    }

    // 6. Success
    return {
      success: true,
      status: 'success',
      registration,
      ticketNumber
    };
  }
}

export default new QRValidationService();
