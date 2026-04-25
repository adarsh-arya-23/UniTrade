/**
 * listingRoutes.js
 *
 * Base path: /api/listings
 */

const express = require('express');
const router = express.Router();
const listingController = require('../controllers/listingController');
const { protect } = require('../middlewares/authMiddleware');
const { upload } = require('../services/uploadService');

/**
 * Custom Error wrapper for Multer
 * If multer throws a file-size limit error or mimetype error,
 * this catches it passes it neatly and safely to express errorHandler.
 */
const handleUpload = (req, res, next) => {
  // 'images' is the name of the expected HTML form field, max 5 files
  const uploadMiddleware = upload.array('images', 5);
  
  uploadMiddleware(req, res, function (err) {
    if (err) {
      // e.g. "File too large" or Custom manual error from filter
      return res.status(400).json({ success: false, message: err.message });
    }
    // Proceed if all good
    next();
  });
};

// ─────────────────────────────────────────────
// IMPORTANT: Routes with specific paths (like /my/items) MUST 
// be defined BEFORE routes with wildcards like /:id
// Otherwise Express treats "my" as an ID in /:id
// ─────────────────────────────────────────────

// Protected: Get listings owned by the logged-in user
router.get('/my/items', protect, listingController.getMyListings);

// Public Routes
router.get('/', listingController.getAllListings);
router.get('/:id', listingController.getListingById);

// Protected Routes
// For POST, apply the 'protect' guard first, then parse multipart/form-data images
router.post('/', protect, handleUpload, listingController.createListing);

router.patch('/:id', protect, listingController.updateListing);
router.delete('/:id', protect, listingController.deleteListing);

module.exports = router;
