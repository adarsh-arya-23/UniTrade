/**
 * userController.js
 *
 * Handles dashboard statistics, public profiles, rating a user,
 * and the blocking mechanism.
 */

const User = require('../models/User');
const Listing = require('../models/Listing');
const Rating = require('../models/Rating');
const { sendSuccess, sendError } = require('../utils/apiResponse');

// ─────────────────────────────────────────────
// GET /api/users/:id
// Public Profile (trust score, recent listings, total items sold)
// ─────────────────────────────────────────────
const getUserProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id)
      .select('name avatar bio trustScore totalRatings createdAt');

    if (!user) return sendError(res, 'User not found', 404);

    // Get active listings for this user
    const activeListings = await Listing.find({ seller: user._id, status: 'Active' })
      .select('title price images createdAt')
      .limit(6);

    return sendSuccess(res, 'User profile fetched', { user, activeListings });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────
// GET /api/users/dashboard/stats
// Protected
// Fetches aggregation stats for the logged-in user dashboard
// ─────────────────────────────────────────────
const getDashboardStats = async (req, res, next) => {
  try {
    const userId = req.user._id;

    const [activeCount, soldCount, totalRevenueResult] = await Promise.all([
      Listing.countDocuments({ seller: userId, status: 'Active' }),
      Listing.countDocuments({ seller: userId, status: 'Sold' }),
      
      // Calculate total money made from "Sold" items
      Listing.aggregate([
        { $match: { seller: userId, status: 'Sold' } },
        { $group: { _id: null, total: { $sum: '$price' } } }
      ])
    ]);

    const totalRevenue = totalRevenueResult.length > 0 ? totalRevenueResult[0].total : 0;

    return sendSuccess(res, 'Dashboard stats fetched', {
      activeListings: activeCount,
      soldItems: soldCount,
      estimatedRevenue: totalRevenue,
      trustScore: req.user.trustScore,
      totalRatings: req.user.totalRatings
    });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────
// POST /api/users/rate
// Protected
// Rate a user after a transaction
// ─────────────────────────────────────────────
const rateUser = async (req, res, next) => {
  try {
    const { revieweeId, listingId, rating, comment } = req.body;
    const reviewerId = req.user._id;

    if (reviewerId.toString() === revieweeId) {
      return sendError(res, 'You cannot rate yourself', 400);
    }

    // Verify the listing exists
    const listing = await Listing.findById(listingId);
    if (!listing) return sendError(res, 'Information missing: Listing not found', 404);

    // Mongoose hook handles Trust Score recalculation automatically
    const newRating = await Rating.create({
      reviewer: reviewerId,
      reviewee: revieweeId,
      listing: listingId,
      rating,
      comment
    });

    return sendSuccess(res, 'Rating submitted successfully', { rating: newRating }, 201);
  } catch (error) {
    // Catch the duplicate error from the unique index (user rating twice)
    if (error.code === 11000) {
      return sendError(res, 'You have already rated this user for this listing', 400);
    }
    next(error);
  }
};

// ─────────────────────────────────────────────
// POST /api/users/block/:id
// Protected
// Adds the specified user ID to the logged-in user's blockedUsers array
// ─────────────────────────────────────────────
const blockUser = async (req, res, next) => {
  try {
    const userToBlock = req.params.id;

    if (req.user._id.toString() === userToBlock) {
      return sendError(res, 'You cannot block yourself', 400);
    }

    // Standard $addToSet prevents duplicates in the array
    await User.findByIdAndUpdate(req.user._id, {
      $addToSet: { blockedUsers: userToBlock }
    });

    return sendSuccess(res, 'User blocked successfully');
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getUserProfile,
  getDashboardStats,
  rateUser,
  blockUser
};
