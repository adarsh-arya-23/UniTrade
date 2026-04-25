/**
 * tokenService.js
 *
 * Two types of tokens used in UniTrade:
 *
 * 1. ACCESS TOKEN (JWT)
 *    - Used for API authentication on every request
 *    - Short-lived (7d by default)
 *    - Sent in Authorization header: "Bearer <token>"
 *    - Contains: { id: userId }
 *
 * 2. VERIFICATION TOKEN (crypto random)
 *    - Used for email verification links
 *    - 64 random bytes → hex string (128 chars)
 *    - Raw token is emailed; SHA-256 hash is stored in DB
 *    - Why hash it? If DB is leaked, attacker can't use stored tokens
 *    - Expires in 24 hours
 */

const jwt = require('jsonwebtoken');
const crypto = require('crypto'); // Built-in Node.js module
const { JWT_SECRET, JWT_EXPIRES_IN } = require('../config/env');

// ─────────────────────────────────────────────
// JWT — Access Token
// ─────────────────────────────────────────────

/**
 * Generate a signed JWT for a user
 * @param {string} userId - MongoDB ObjectId of the user
 * @returns {string} Signed JWT token
 */
const generateAccessToken = (userId) => {
  return jwt.sign({ id: userId }, JWT_SECRET, {
    expiresIn: JWT_EXPIRES_IN,
  });
};

/**
 * Verify and decode a JWT
 * @param {string} token - JWT string
 * @returns {object} Decoded payload { id, iat, exp }
 * @throws JsonWebTokenError | TokenExpiredError
 */
const verifyAccessToken = (token) => {
  return jwt.verify(token, JWT_SECRET);
};

// ─────────────────────────────────────────────
// Crypto — Verification Token
// ─────────────────────────────────────────────

/**
 * Generate a secure random email verification token
 * Returns both the raw token (to email) and the hashed version (to store in DB)
 *
 * @returns {{ rawToken: string, hashedToken: string, expires: Date }}
 */
const generateVerificationToken = () => {
  // 64 random bytes → 128-char hex string
  const rawToken = crypto.randomBytes(64).toString('hex');

  // SHA-256 hash of the raw token → store this in DB
  const hashedToken = crypto
    .createHash('sha256')
    .update(rawToken)
    .digest('hex');

  // Token expires in 24 hours
  const expires = new Date(Date.now() + 24 * 60 * 60 * 1000);

  return { rawToken, hashedToken, expires };
};

/**
 * Hash a received raw token to compare against stored hash
 * @param {string} rawToken - Token received from email link
 * @returns {string} SHA-256 hash
 */
const hashToken = (rawToken) => {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
};

module.exports = {
  generateAccessToken,
  verifyAccessToken,
  generateVerificationToken,
  hashToken,
};
