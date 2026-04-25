/**
 * apiResponse.js
 * Standardizes all API responses across the app.
 * Every endpoint should use these helpers instead of writing res.json() manually.
 *
 * Response shape:
 * {
 *   success: true | false,
 *   message: "Human readable message",
 *   data: {} | null       (only on success)
 *   errors: [] | null     (only on validation errors)
 * }
 */

/**
 * Send a successful response
 * @param {object} res - Express response object
 * @param {string} message - Success message
 * @param {object|array} data - Payload to send back
 * @param {number} statusCode - HTTP status code (default 200)
 */
const sendSuccess = (res, message, data = null, statusCode = 200) => {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
  });
};

/**
 * Send an error response
 * @param {object} res - Express response object
 * @param {string} message - Error message
 * @param {number} statusCode - HTTP status code (default 500)
 * @param {array} errors - Optional array of validation errors
 */
const sendError = (res, message, statusCode = 500, errors = null) => {
  const response = {
    success: false,
    message,
  };
  if (errors) response.errors = errors;
  return res.status(statusCode).json(response);
};

module.exports = { sendSuccess, sendError };
