/**
 * env.js
 * Centralizes all environment variable access.
 * Import from here instead of using process.env directly across the codebase.
 * This makes it easy to audit, rename, or add defaults in one place.
 */

require('dotenv').config();

module.exports = {
  // Server
  PORT: process.env.PORT || 5000,
  NODE_ENV: process.env.NODE_ENV || 'development',

  // Database
  MONGO_URI: process.env.MONGO_URI,

  // JWT
  JWT_SECRET: process.env.JWT_SECRET,
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',

  // Email (Nodemailer)
  EMAIL_HOST: process.env.EMAIL_HOST,
  EMAIL_PORT: process.env.EMAIL_PORT || 587,
  EMAIL_USER: process.env.EMAIL_USER,
  EMAIL_PASS: process.env.EMAIL_PASS,
  EMAIL_FROM: process.env.EMAIL_FROM || 'UniTrade <no-reply@unitrade.edu>',

  // Frontend URL (used in verification email links)
  CLIENT_URL: process.env.CLIENT_URL || 'http://localhost:3000',

  // Allowed college email domain
  ALLOWED_EMAIL_DOMAIN: process.env.ALLOWED_EMAIL_DOMAIN || 'college.edu',
};
