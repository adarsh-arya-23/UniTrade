/**
 * emailService.js
 *
 * Handles all outbound emails using Nodemailer.
 *
 * Dev Strategy:
 * - If EMAIL_USER / EMAIL_PASS are placeholders, emails won't send
 * - Instead, the verification link is printed to the console in development
 * - This means you can test the full auth flow WITHOUT setting up Mailtrap
 *
 * Production: Replace EMAIL_* vars with real SMTP credentials (Mailtrap, SendGrid, Gmail)
 */

const nodemailer = require('nodemailer');
const { EMAIL_HOST, EMAIL_PORT, EMAIL_USER, EMAIL_PASS, EMAIL_FROM, CLIENT_URL, NODE_ENV } = require('../config/env');

// ─────────────────────────────────────────────
// Create transporter (reused across all emails)
// ─────────────────────────────────────────────

const createTransporter = () => {
  return nodemailer.createTransport({
    host: EMAIL_HOST,
    port: EMAIL_PORT,
    secure: EMAIL_PORT == 465, // true for port 465, false for 587
    auth: {
      user: EMAIL_USER,
      pass: EMAIL_PASS,
    },
  });
};

// ─────────────────────────────────────────────
// Core send function with dev fallback
// ─────────────────────────────────────────────

const sendEmail = async ({ to, subject, html }) => {
  // In dev with placeholder credentials, just log to console
  const isPlaceholder =
    !EMAIL_USER ||
    EMAIL_USER.includes('your_') ||
    EMAIL_USER.includes('mailtrap');

  if (NODE_ENV === 'development' && isPlaceholder) {
    console.log('\n📧 ─────────── DEV EMAIL (not sent) ───────────');
    console.log(`   To      : ${to}`);
    console.log(`   Subject : ${subject}`);
    console.log(`   Body    : [HTML email — check logs for link]`);
    console.log('─────────────────────────────────────────────\n');
    return; // Skip actual sending
  }

  const transporter = createTransporter();
  await transporter.sendMail({
    from: EMAIL_FROM,
    to,
    subject,
    html,
  });
};

// ─────────────────────────────────────────────
// Email Templates
// ─────────────────────────────────────────────

/**
 * Send college email verification link
 * @param {object} user - User document { name, email }
 * @param {string} rawToken - The unHashed token (goes in the URL)
 */
const sendVerificationEmail = async (user, rawToken) => {
  const verifyUrl = `${CLIENT_URL}/verify-email?token=${rawToken}`;

  // Always log in dev so you can click the link directly
  if (NODE_ENV === 'development') {
    console.log('\n🔗 ─────── VERIFICATION LINK (DEV) ───────────');
    console.log(`   ${verifyUrl}`);
    console.log('─────────────────────────────────────────────\n');
  }

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #4f46e5;">Welcome to UniTrade 🎓</h2>
      <p>Hi <strong>${user.name}</strong>,</p>
      <p>Thanks for signing up! Please verify your college email to activate your account.</p>
      <a href="${verifyUrl}"
         style="display:inline-block; padding:12px 28px; background:#4f46e5;
                color:#fff; border-radius:6px; text-decoration:none; font-weight:bold; margin: 16px 0;">
        Verify Email
      </a>
      <p style="color: #888; font-size: 13px;">
        This link expires in <strong>24 hours</strong>.<br/>
        If you didn't sign up, ignore this email.
      </p>
      <hr style="border:none; border-top:1px solid #eee;" />
      <p style="color: #aaa; font-size: 12px;">UniTrade — Campus Marketplace</p>
    </div>
  `;

  await sendEmail({
    to: user.email,
    subject: 'Verify your UniTrade account',
    html,
  });
};

module.exports = {
  sendVerificationEmail,
};
