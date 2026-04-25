/**
 * Report.js — Mongoose Model
 *
 * Allows users to report suspicious listings or inappropriate behavior.
 * This is meant to be reviewed by admins.
 */

const mongoose = require('mongoose');

const reportSchema = new mongoose.Schema(
  {
    reporter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    reportedUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    reportedListing: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Listing',
    },
    reason: {
      type: String,
      required: [true, 'Please provide a reason for the report'],
      enum: [
        'Scam or Fraud',
        'Inappropriate Content',
        'Counterfeit Item',
        'Abusive Behavior',
        'Other',
      ],
    },
    details: {
      type: String,
      maxlength: 500,
    },
    status: {
      type: String,
      enum: ['Pending', 'Reviewed', 'Resolved'],
      default: 'Pending',
    },
  },
  {
    timestamps: true,
  }
);

// Ensure that a report is either about a User or a Listing, but not neither
reportSchema.pre('validate', function (next) {
  if (!this.reportedUser && !this.reportedListing) {
    next(new Error('A report must target either a User or a Listing.'));
  } else {
    next();
  }
});

module.exports = mongoose.model('Report', reportSchema);
