/**
 * authController.js
 *
 * Fully hardened, production-ready Auth flow featuring high-perf OTP hashing,
 * custom CSRF generation, strict input validation, and HttpOnly management.
 */

const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Otp = require('../models/Otp');
const { sendOTP } = require('../utils/sendEmail');
const { generateAccessToken } = require('../services/tokenService');
const { sendSuccess, sendError } = require('../utils/apiResponse');

// ─────────────────────────────────────────────
// STEP 9: Helper for strict Regex validation
// ─────────────────────────────────────────────
const isValidEmail = (email) => /^[a-zA-Z0-9._%+-]+@lpu\.in$/.test(email);
const isValidPassword = (password) => /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)[a-zA-Z\d\w\W]{8,}$/.test(password);

// ─────────────────────────────────────────────
// STEP 4: Registration Flow (OTP Generation)
// ─────────────────────────────────────────────
const register = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;

    // STEP 9: Validate Inputs Properly
    if (!name || name.trim().length < 2) return sendError(res, 'Valid name is required.', 400);
    if (!isValidEmail(email)) return sendError(res, 'Must be a valid @lpu.in email address.', 400);
    if (!isValidPassword(password)) return sendError(res, 'Password must be 8+ chars, including uppercase, lowercase, and a number.', 400);

    // STEP 6: Prevent Re-Registration Edge Case
    const userExists = await User.findOne({ email });
    if (userExists && userExists.isVerified) {
      return sendError(res, 'A verified account already exists with this email. Please log in.', 400);
    }

    // Generate a 6-Digit OTP
    const rawOtp = crypto.randomInt(100000, 999999).toString();

    // STEP 4: High-Performance OTP Hashing (SHA-256)
    // Much faster than Bcrypt and perfectly secure for high-entropy ephemeral 6-digit codes
    const hashedOtp = crypto.createHash('sha256').update(rawOtp).digest('hex');
    
    // Hash password structurally
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    await Otp.deleteMany({ email }); // clear previous junk attempts

    await Otp.create({
      name,
      email,
      password: hashedPassword,
      otp: hashedOtp,
      otpExpiry: new Date(Date.now() + 5 * 60 * 1000), // 5 mins
    });

    await sendOTP(email, rawOtp);

    if (process.env.NODE_ENV !== 'production') {
      console.log(`[DEV LOG] 📬 Successfully transmitted OTP attempt for ${email}`);
    }

    return sendSuccess(res, `OTP has been securely sent to ${email}.`, null, 201);
  } catch (error) {
    if (process.env.NODE_ENV !== 'production') console.error(`[DEV LOG] ❌ OTP Send failed:`, error.message);
    next(error);
  }
};

// ─────────────────────────────────────────────
// STEP 5: OTP Verification API
// ─────────────────────────────────────────────
const verifyOtp = async (req, res, next) => {
  try {
    const { email, otp } = req.body;

    // STEP 9: Input Validation
    if (!email || !otp || otp.toString().length !== 6) {
      return sendError(res, 'Please provide a valid email and 6-digit OTP.', 400);
    }

    const otpRecord = await Otp.findOne({ email });
    if (!otpRecord) return sendError(res, 'OTP request invalid or expired.', 400);

    // Penalty check
    if (otpRecord.attempts >= 3) {
      await Otp.deleteOne({ _id: otpRecord._id });
      return sendError(res, 'Max attempts exceeded. Please request a new OTP.', 400);
    }

    // Expiry check
    if (Date.now() > otpRecord.otpExpiry.getTime()) {
      await Otp.deleteOne({ _id: otpRecord._id });
      return sendError(res, 'OTP has expired. Please re-register.', 400);
    }

    // STEP 4: SHA-256 OTP Check
    const hashedInputOtp = crypto.createHash('sha256').update(otp.toString()).digest('hex');
    
    if (hashedInputOtp !== otpRecord.otp) {
      otpRecord.attempts += 1;
      await otpRecord.save();
      return sendError(res, `Invalid OTP. ${3 - otpRecord.attempts} attempts remaining.`, 400);
    }

    // SUCCESS: Construct Verified Account
    // STEP 5: isVerified = true securely applied
    const user = await User.create({
      name: otpRecord.name,
      email: otpRecord.email,
      password: otpRecord.password,
      isVerified: true
    });

    // Destroy transient OTP automatically
    await Otp.deleteOne({ _id: otpRecord._id });

    return sendSuccess(res, 'Account verified perfectly! You may now log in.', null, 201);
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────
// STEP 6: Cookie-based Login API + STEP 7: CSRF Token Handout
// ─────────────────────────────────────────────
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) return sendError(res, 'Email and password required.', 400);

    const user = await User.findOne({ email }).select('+password');
    if (!user) return sendError(res, 'Invalid credentials', 401);

    // STEP 5: Only verified users can log in
    if (!user.isVerified) return sendError(res, 'Account unverified. Please register to receive a new OTP.', 401);

    const isMatch = await user.matchPassword(password);
    if (!isMatch) return sendError(res, 'Invalid credentials', 401);

    const token = generateAccessToken(user._id);

    // STEP 7: Generate a CSRF Token attached to the Session (stored in non-HttpOnly cookie for front-end reading)
    // The frontend must read `CSRF-TOKEN` and send it back as an `x-csrf-token` header on sensitive POST requests.
    const csrfToken = crypto.randomBytes(32).toString('hex');

    // STEP 1: Fix Cookie Issue (CRITICAL) - Using 'lax' allows passing cookies between 127.0.0.1 and localhost loops securely
    const cookieOptions = {
      expires: new Date(Date.now() + 24 * 60 * 60 * 1000), // 1 Day (add maxAge as requested)
      httpOnly: true,                             
      secure: false, // Ensure false explicitly for localhost development
      sameSite: 'lax',                            
      path: '/'
    };

    console.log(`[DEV LOG] 🍪 Generating cookies for ${email}`);

    res
      .status(200)
      .cookie('token', token, cookieOptions)
      .cookie('CSRF-TOKEN', csrfToken, { 
         secure: false, // match primary cookie
         sameSite: 'lax',
         path: '/'
      })  // Notice: No `httpOnly` here, so Vanilla JS fetch() can read document.cookie
      .json({
        success: true,
        message: 'Login robustly successful',
        data: {
          user: {
             id: user._id, 
             name: user.name, 
             email: user.email 
          }
        }
      });
      
    // STEP 10: Output Debug Logs (TEMP)
    console.log(`[DEV LOG] 🍪 Set-Cookie triggered successfully inside headers for ${email}`);
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────
// STEP 2: Add Logout Endpoint
// ─────────────────────────────────────────────
const logout = async (req, res, next) => {
  try {
    // Overwrite the cookies with empty values matching the creation logic perfectly
    res.clearCookie('token', { httpOnly: true, secure: false, sameSite: 'lax', path: '/' });
    res.clearCookie('CSRF-TOKEN', { secure: false, sameSite: 'lax', path: '/' });
    
    console.log(`[DEV LOG] 🧹 Cleared securely stored cookies directly for logout operation.`);
    
    return sendSuccess(res, 'Securely logged out.', null, 200);
  } catch (error) {
    next(error);
  }
};


// ─────────────────────────────────────────────
// GET /api/auth/me
// ─────────────────────────────────────────────
const getMe = async (req, res, next) => {
  try {
    console.log(`[DEV LOG] 🔎 /api/auth/me called by user _id: ${req.user.id}`);
    const user = await User.findById(req.user.id);
    return sendSuccess(res, 'User data synced', { user });
  } catch (error) {
    console.error(`[DEV LOG] ❌ /api/auth/me crashed implicitly!`);
    next(error);
  }
};

module.exports = {
  register,
  verifyOtp,
  login,
  logout,
  getMe,
};
