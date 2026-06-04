/**
 * Attendance Service to handle API requests for QR validation and statistics.
 */

/**
 * Sends a scanned QR code to the backend for ticket validation and attendance check-in.
 * @param {string} eventId - The current active event ID
 * @param {string} qrCode - The raw string scanned from the QR code (JSON payload)
 * @param {string} token - Authentication JWT token
 * @returns {Promise<object>} API JSON response
 */
export const scanTicket = async (eventId, qrCode, token) => {
  try {
    const response = await fetch('/api/attendance/scan', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ eventId, qrCode })
    });
    
    return await response.json();
  } catch (error) {
    console.error('API Error in scanTicket:', error);
    return {
      success: false,
      message: 'Failed to connect to the check-in server.'
    };
  }
};

/**
 * Retrieves check-in statistics and a live participant list for a specific event.
 * @param {string} eventId - The active event ID
 * @param {string} token - Authentication JWT token
 * @returns {Promise<object>} API JSON response
 */
export const getAttendanceStats = async (eventId, token) => {
  try {
    const response = await fetch(`/api/attendance/stats/${eventId}`, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });
    
    return await response.json();
  } catch (error) {
    console.error('API Error in getAttendanceStats:', error);
    return {
      success: false,
      message: 'Failed to retrieve attendance statistics.'
    };
  }
};
