/**
 * csrfMiddleware.js
 *
 * Implements the stateless "Double Submit Cookie" CSRF protection pattern.
 * Requires the frontend to read the 'CSRF-TOKEN' from document.cookie 
 * and attach it to the 'X-CSRF-Token' header on all state-changing requests.
 */

const { sendError } = require('../utils/apiResponse');

const verifyCsrfToken = (req, res, next) => {
  // Safe requests (GET, HEAD, OPTIONS) do not mutate state and are CSRF immune intrinsically
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    return next();
  }

  // Double Submit Verification Mechanism
  const cookieCsrf = req.cookies && req.cookies['CSRF-TOKEN'];
  const headerCsrf = req.get('X-CSRF-Token');

  // Ensure both the cookie exists via origin browser setting and the JS engine explicitly passed the header
  if (!cookieCsrf || !headerCsrf || cookieCsrf !== headerCsrf) {
    if (process.env.NODE_ENV !== 'production') {
       console.log(`[DEV LOG] 🛡️ CSRF Verification Failed! Cookie: ${cookieCsrf ? 'PRESENT' : 'MISSING'} | Header: ${headerCsrf ? 'PRESENT' : 'MISSING'}`);
    }
    return sendError(res, 'CSRF verification failed. Request blocked natively by security perimeter.', 403);
  }

  next(); // Token safely authenticates origin state mutations
};

module.exports = verifyCsrfToken;
