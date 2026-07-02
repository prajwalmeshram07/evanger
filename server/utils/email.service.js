const nodemailer = require('nodemailer');

exports.sendTicketEmail = async (options) => {
  try {
    // Generate test SMTP service account from ethereal.email
    let testAccount = await nodemailer.createTestAccount();

    const transporter = nodemailer.createTransport({
      host: 'smtp.ethereal.email',
      port: 587,
      secure: false, // true for 465, false for other ports
      auth: {
        user: testAccount.user, // generated ethereal user
        pass: testAccount.pass  // generated ethereal password
      }
    });

    const message = {
      from: '"EventFlow AI" <noreply@eventflow.ai>',
      to: options.email,
      subject: `Your Ticket for ${options.eventName}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #2C362B;">Registration Successful!</h2>
          <p>Hi ${options.userName},</p>
          <p>You have successfully registered for <strong>${options.eventName}</strong>.</p>
          <div style="background-color: #f4f3f0; padding: 20px; border-radius: 10px; margin: 20px 0;">
            <p><strong>Date:</strong> ${new Date(options.date).toLocaleDateString()}</p>
            <p><strong>Venue:</strong> ${options.venue}</p>
            <p><strong>Ticket Number:</strong> ${options.ticketNumber}</p>
            <div style="text-align: center; margin-top: 20px;">
              <img src="${options.qrCode}" alt="QR Ticket" style="width: 200px; height: 200px; border: 4px solid white; border-radius: 10px;"/>
            </div>
          </div>
          <p>Please present this QR code at the entrance.</p>
        </div>
      `
    };

    const info = await transporter.sendMail(message);
    console.log('Ticket email sent! Preview URL: %s', nodemailer.getTestMessageUrl(info));
  } catch (err) {
    console.error('Error sending email', err);
  }
};
