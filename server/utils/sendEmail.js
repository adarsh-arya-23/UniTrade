/**
 * sendEmail.js
 *
 * Real, production-ready Nodemailer integration using provided SMTP/Gmail accounts.
 */

const nodemailer = require('nodemailer');
const { EMAIL_USER, EMAIL_PASS } = require('../config/env');

/**
 * Reusable utility function to send OTP via email
 * @param {string} email - Destination address
 * @param {string} otp - The 6-digit one-time password
 */
const sendOTP = async (email, otp) => {
  try {
    // STEP 6: Graceful error handling for missing EMAIL_USER
    if (!EMAIL_USER || !EMAIL_PASS) {
      console.warn('⚠️  Nodemailer Environment credentials missing. OTP email bypassed natively. Check .env');
      // For development: print it to console natively so UX doesn't break
      if (process.env.NODE_ENV !== 'production') {
         console.log(`[DEV LOG] 👉 Mock OTP for ${email}: ${otp}`);
         return true; 
      }
      throw new Error('Email service configuration missing natively.');
    }

    // Basic standard setup for Gmail or generic SMTP integration
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: EMAIL_USER,
        pass: EMAIL_PASS,
      },
    });

    const mailOptions = {
      from: `"UniTrade Campus" <${EMAIL_USER}>`,
      to: email,
      subject: 'UniTrade - Verify your College Email (OTP)',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #ddd; border-top: 5px solid #6366f1;">
          <h2>Verify Your Identity</h2>
          <p>You recently attempted to register an account on the UniTrade Marketplace.</p>
          <p>Please use the following 6-digit One Time Password (OTP) to continue your registration:</p>
          
          <div style="text-align: center; margin: 30px 0;">
            <p style="font-size: 32px; font-weight: bold; letter-spacing: 5px; color: #4f46e5;">${otp}</p>
          </div>
          
          <p style="font-size: 0.9em; color: gray;">This OTP is valid for 5 minutes. Do not share this code with anyone.</p>
        </div>
      `,
    };

    const info = await transporter.sendMail(mailOptions);
    console.log(`✉️ Email verified & sent to ${email} (Message ID: ${info.messageId})`);
    return true;

  } catch (error) {
    console.error('Email sending failed:', error.message);
    throw new Error('Email service could not process the request');
  }
};

module.exports = {
  sendOTP,
};
