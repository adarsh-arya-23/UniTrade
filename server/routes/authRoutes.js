/**
 * authRoutes.js
 *
 * Base path: /api/auth
 */

const express = require('express');
const router = express.Router();
const rateLimit = require('express-rate-limit');
const authController = require('../controllers/authController');
const { protect } = require('../middlewares/authMiddleware');

// ─────────────────────────────────────────────
// STEP 3: Add Web Application Rate Limiting
// ─────────────────────────────────────────────
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes window
  max: 5, // Limit exactly 5 requests per IP in that window
  message: {
    success: false,
    message: 'Too many account interaction requests from this IP. Please wait 15 minutes.',
  },
  standardHeaders: true, // Returns rate limit info in `RateLimit-*` headers
  legacyHeaders: false, // Disables `X-RateLimit-*` headers
});

// Protect the creation routes structurally
router.post('/register', authLimiter, authController.register);
router.post('/verify-otp', authLimiter, authController.verifyOtp);
router.post('/login', authLimiter, authController.login);

// STEP 2: Expose Logout
router.post('/logout', authController.logout);

router.get('/me', protect, authController.getMe);

module.exports = router;
