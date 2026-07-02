const QRCode = require('qrcode');

exports.generateTicketQR = async (registrationId, eventId, userId, ticketNumber) => {
  try {
    const qrData = JSON.stringify({
      registrationId,
      eventId,
      userId,
      ticketNumber
    });
    // Generate Base64 string
    const qrCodeImage = await QRCode.toDataURL(qrData);
    return qrCodeImage;
  } catch (err) {
    console.error('Error generating QR code', err);
    return null;
  }
};
