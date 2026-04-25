/**
 * Otp.js — Mongoose Model
 *
 * Stores transient registration requests along with their OTPs 
 * so that full user accounts are only created after successful email verification.
 */

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const otpSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true
    },
    password: {
      type: String,
      required: true
    },
    otp: {
      type: String, // Store Hashed OTP
      required: true
    },
    otpExpiry: {
      type: Date,
      required: true,
    },
    attempts: {
      type: Number,
      default: 0
    },
    isVerified: {
      type: Boolean,
      default: false
    }
  },
  { timestamps: true }
);

// Auto-delete unused OTP requests after 10 minutes to save DB space
otpSchema.index({ createdAt: 1 }, { expireAfterSeconds: 600 });

module.exports = mongoose.model('Otp', otpSchema);
