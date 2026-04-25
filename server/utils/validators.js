/**
 * validators.js
 *
 * Reusable express-validator rule chains.
 * Import these arrays into route files and spread them before the controller.
 *
 * Usage in routes:
 *   router.post('/register', registerValidation, authController.register);
 *
 * In controller, call: validationResult(req) to check for errors.
 */

const { body } = require('express-validator');

// ─────────────────────────────────────────────
// Register
// ─────────────────────────────────────────────
const registerValidation = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Name is required')
    .isLength({ min: 2, max: 50 })
    .withMessage('Name must be between 2 and 50 characters'),

  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email is required')
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail(),

  body('password')
    .notEmpty()
    .withMessage('Password is required')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters')
    .matches(/\d/)
    .withMessage('Password must contain at least one number'),
];

// ─────────────────────────────────────────────
// Login
// ─────────────────────────────────────────────
const loginValidation = [
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email is required')
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail(),

  body('password')
    .notEmpty()
    .withMessage('Password is required'),
];

module.exports = {
  registerValidation,
  loginValidation,
};
