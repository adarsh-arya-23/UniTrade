/**
 * listingController.js
 *
 * Handles all CRUD endpoints for marketplace listings.
 */

const Listing = require('../models/Listing');
const { sendSuccess, sendError } = require('../utils/apiResponse');
const fs = require('fs');
const path = require('path');

// ─────────────────────────────────────────────
// POST /api/listings
// Protected
// ─────────────────────────────────────────────
const createListing = async (req, res, next) => {
  try {
    const { title, description, price, condition, category, location } = req.body;

    // Grab file paths if Multer processed any uploaded images
    let images = [];
    if (req.files && req.files.length > 0) {
      // Create relative URL paths format: /uploads/filename.jpg
      images = req.files.map((file) => `/uploads/${file.filename}`);
    }

    const listing = await Listing.create({
      title,
      description,
      price,
      condition,
      category,
      location,
      seller: req.user._id, // Set the seller to the authenticated user
      images,
    });

    return sendSuccess(res, 'Listing created successfully', { listing }, 201);
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────
// GET /api/listings
// Public
// ─────────────────────────────────────────────
const getAllListings = async (req, res, next) => {
  try {
    const { search, category, condition, minPrice, maxPrice, sort = 'newest' } = req.query;

    // 1. Build Query Object
    let query = { status: 'Active' }; // Only show active items in the main feed

    if (search) {
      // Uses the text index defined in the model: { $text: { $search: "iphone" } }
      query.$text = { $search: search };
    }

    if (category) query.category = category;
    if (condition) query.condition = condition;
    
    // Price range filtering
    if (minPrice || maxPrice) {
      query.price = {};
      if (minPrice) query.price.$gte = Number(minPrice);
      if (maxPrice) query.price.$lte = Number(maxPrice);
    }

    // 2. Build Sort Logic
    let sortOptions = { createdAt: -1 }; // newest by default
    if (sort === 'oldest') sortOptions = { createdAt: 1 };
    if (sort === 'priceAsc') sortOptions = { price: 1 };
    if (sort === 'priceDesc') sortOptions = { price: -1 };

    // 3. Execute Query
    // Populate simple seller details so frontend can show who is selling it
    const listings = await Listing.find(query)
      .sort(sortOptions)
      .populate('seller', 'name avatar trustScore')
      .lean(); // Faster execution when returning read-only JSON

    return sendSuccess(res, 'Listings fetched successfully', { count: listings.length, listings });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────
// GET /api/listings/:id
// Public
// ─────────────────────────────────────────────
const getListingById = async (req, res, next) => {
  try {
    const listing = await Listing.findById(req.params.id)
      .populate('seller', 'name avatar trustScore createdAt bio');

    if (!listing) {
      return sendError(res, 'Listing not found', 404);
    }

    return sendSuccess(res, 'Listing fetched successfully', { listing });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────
// PATCH /api/listings/:id
// Protected (Owner only)
// ─────────────────────────────────────────────
const updateListing = async (req, res, next) => {
  try {
    let listing = await Listing.findById(req.params.id);

    if (!listing) {
      return sendError(res, 'Listing not found', 404);
    }

    // Verify Ownership
    if (listing.seller.toString() !== req.user._id.toString()) {
      return sendError(res, 'You do not have permission to update this listing', 403);
    }

    // Prevent updating a sold/expired item's core details unless explicitly allowed
    if (listing.status !== 'Active') {
      // If the only updating field is status, allow it (e.g., Sold -> Active)
      // Otherwise block edits
      const editFields = Object.keys(req.body);
      if (editFields.length > 1 || editFields[0] !== 'status') {
         return sendError(res, `Cannot edit a listing that is marked as ${listing.status}`, 400);
      }
    }

    // Update fields (excluding images — those require a separate sophisticated endpoint usually)
    const { title, description, price, condition, category, location, status } = req.body;
    
    if (title) listing.title = title;
    if (description) listing.description = description;
    if (price) listing.price = price;
    if (condition) listing.condition = condition;
    if (category) listing.category = category;
    if (location) listing.location = location;
    if (status) listing.status = status; // Active / Sold / Expired

    await listing.save();

    return sendSuccess(res, 'Listing updated successfully', { listing });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────
// DELETE /api/listings/:id
// Protected (Owner only)
// ─────────────────────────────────────────────
const deleteListing = async (req, res, next) => {
  try {
    const listing = await Listing.findById(req.params.id);

    if (!listing) {
      return sendError(res, 'Listing not found', 404);
    }

    // Verify Ownership
    if (listing.seller.toString() !== req.user._id.toString()) {
      return sendError(res, 'You do not have permission to delete this listing', 403);
    }

    // Remove associated images from the local filesystem
    if (listing.images && listing.images.length > 0) {
      listing.images.forEach(imgUrl => {
        // imgUrl looks like "/uploads/filename.jpg"
        const filePath = path.join(__dirname, '../..', imgUrl);
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath); // delete file
        }
      });
    }

    await Listing.deleteOne({ _id: listing._id });

    return sendSuccess(res, 'Listing deleted successfully');
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────
// GET /api/listings/my/items
// Protected
// ─────────────────────────────────────────────
const getMyListings = async (req, res, next) => {
  try {
    const listings = await Listing.find({ seller: req.user._id })
      .sort({ createdAt: -1 });

    return sendSuccess(res, 'Your listings fetched successfully', { count: listings.length, listings });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createListing,
  getAllListings,
  getListingById,
  updateListing,
  deleteListing,
  getMyListings
};
