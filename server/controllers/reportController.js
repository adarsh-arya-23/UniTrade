/**
 * reportController.js
 *
 * Allows users to submit reports against malicious actors or items.
 */

const Report = require('../models/Report');
const { sendSuccess } = require('../utils/apiResponse');

// ─────────────────────────────────────────────
// POST /api/reports
// Protected
// ─────────────────────────────────────────────
const createReport = async (req, res, next) => {
  try {
    const { reportedUser, reportedListing, reason, details } = req.body;

    const report = await Report.create({
      reporter: req.user._id,
      reportedUser: reportedUser || undefined, // undefined prevents empty strings being sent to ObjectId
      reportedListing: reportedListing || undefined,
      reason,
      details
    });

    return sendSuccess(res, 'Report submitted successfully. Our team will review it shortly.', { report }, 201);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createReport
};
