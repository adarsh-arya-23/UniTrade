/**
 * authMiddleware.js
 *
 * Modified to extract JWT from Secure Cookies instead of localHeaders.
 */

const jwt = require('jsonwebtoken');
const { sendError } = require('../utils/apiResponse');
const { JWT_SECRET } = require('../config/env');
const User = require('../models/User');
const verifyCsrfToken = require('./csrfMiddleware');

const protect = async (req, res, next) => {
  let token;

  // 1. Check cookies for token (Primary HttpOnly mechanism)
  if (req.cookies && req.cookies.token) {
    token = req.cookies.token;
  } 
  // 2. Fallback to Bearer token Header (Useful if APIs are hit by mobile apps outside browsers)
  else if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }

  // 3. Rejection
  if (!token) {
    if (process.env.NODE_ENV !== 'production') {
       console.error('[DEV LOG] ❌ Incoming Request Rejected: JWT Cookie missing or stripped by CORS!');
    }
    return sendError(res, 'Not authorized to access this route. Please login.', 401);
  }

  try {
    // 4. Verification
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = await User.findById(decoded.id);

    if (process.env.NODE_ENV !== 'production') {
      console.log(`[DEV LOG] 🔑 JWT Cookie Validated successfully for user _id: ${req.user._id}`);
    }

    if (!req.user) {
       return sendError(res, 'User account no longer exists.', 401);
    }

    // 5. Execute CSRF Verification natively now that we know who they are securely
    // We bind it inside a pseudo-middleware block explicitly
    verifyCsrfToken(req, res, next);
    
  } catch (error) {
    return sendError(res, 'Not authorized. Token failed validation.', 401);
  }
};

module.exports = {
  protect,
};
