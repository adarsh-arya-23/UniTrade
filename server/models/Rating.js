/**
 * Rating.js — Mongoose Model
 *
 * Represents a review left by a buyer for a seller (or vice-versa).
 * Includes a Mongoose post-save hook to automatically recalculate
 * the user's trust score whenever a new rating is added.
 */

const mongoose = require('mongoose');

const ratingSchema = new mongoose.Schema(
  {
    reviewer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    reviewee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    listing: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Listing',
      required: true,
    },
    rating: {
      type: Number,
      required: [true, 'Please provide a rating'],
      min: 1,
      max: 5,
    },
    comment: {
      type: String,
      maxlength: 300,
    },
  },
  {
    timestamps: true,
  }
);

// A user can only rate another user ONCE per listing
ratingSchema.index({ reviewer: 1, reviewee: 1, listing: 1 }, { unique: true });

// ─────────────────────────────────────────────
// STATIC METHOD: Recalculate Trust Score
// ─────────────────────────────────────────────
ratingSchema.statics.calculateAvgTrustScore = async function (revieweeId) {
  // Use MongoDB Aggregation pipeline to quickly calculate the average
  const stats = await this.aggregate([
    {
      $match: { reviewee: revieweeId },
    },
    {
      $group: {
        _id: '$reviewee',
        totalRatings: { $sum: 1 },
        avgRating: { $avg: '$rating' },
      },
    },
  ]);

  if (stats.length > 0) {
    // If ratings exist, update the User model
    await mongoose.model('User').findByIdAndUpdate(revieweeId, {
      totalRatings: stats[0].totalRatings,
      trustScore: Math.round(stats[0].avgRating * 10) / 10, // Round to 1 decimal place
    });
  } else {
    // No ratings left (e.g., all were deleted)
    await mongoose.model('User').findByIdAndUpdate(revieweeId, {
      totalRatings: 0,
      trustScore: 0,
    });
  }
};

// ─────────────────────────────────────────────
// HOOKS: Run the calculator AFTER save or delete
// ─────────────────────────────────────────────
ratingSchema.post('save', function () {
  // this points to the newly saved rating document
  this.constructor.calculateAvgTrustScore(this.reviewee);
});

ratingSchema.post('findOneAndDelete', async function (doc) {
  if (doc) {
    doc.constructor.calculateAvgTrustScore(doc.reviewee);
  }
});

module.exports = mongoose.model('Rating', ratingSchema);
