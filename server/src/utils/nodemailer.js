import nodemailer from 'nodemailer';
import logger from './logger.js';

let transporter = null;

const initMailTransporter = async () => {
  if (transporter) return transporter;

  const host = process.env.SMTP_HOST || 'smtp.ethereal.email';
  const port = parseInt(process.env.SMTP_PORT || '587');
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (user && pass) {
    // Real SMTP configuration
    transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user, pass },
    });
    logger.info(`Nodemailer initialized with custom SMTP: ${host}`);
  } else {
    // Ethereal fallback for development
    try {
      const testAccount = await nodemailer.createTestAccount();
      transporter = nodemailer.createTransport({
        host: 'smtp.ethereal.email',
        port: 587,
        secure: false,
        auth: {
          user: testAccount.user,
          pass: testAccount.pass,
        },
      });
      logger.info(`Nodemailer fallback initialized with Ethereal Email.`);
      logger.info(`Test user: ${testAccount.user}`);
      logger.info(`Test pass: ${testAccount.pass}`);
    } catch (err) {
      logger.error(`Failed to initialize Ethereal Email: ${err.message}`);
      // Null-object pattern transporter that does not crash
      transporter = {
        sendMail: async (mailOptions) => {
          logger.warn(`Email simulation (Transporter not configured): Sending to ${mailOptions.to}`);
          return { messageId: 'simulated-id', previewUrl: 'http://localhost/no-email-sent' };
        }
      };
    }
  }

  return transporter;
};

export const sendEmail = async ({ to, subject, text, html }) => {
  try {
    const mailTransporter = await initMailTransporter();
    const mailOptions = {
      from: `"evanger System" <noreply@evanger.edu>`,
      to,
      subject,
      text,
      html,
    };

    const info = await mailTransporter.sendMail(mailOptions);
    logger.info(`Email sent to ${to}: ${info.messageId}`);
    
    // Log preview link if using Ethereal
    const previewUrl = nodemailer.getTestMessageUrl(info);
    if (previewUrl) {
      logger.info(`Email preview URL: ${previewUrl}`);
    }
    
    return { success: true, previewUrl };
  } catch (error) {
    logger.error(`Error sending email to ${to}: ${error.message}`);
    return { success: false, error: error.message };
  }
};
