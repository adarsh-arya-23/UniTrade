/**
 * userRoutes.js
 *
 * Base path: /api/users
 */

const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { protect } = require('../middlewares/authMiddleware');

// Dashboard endpoints (MUST go before /:id)
router.get('/dashboard/stats', protect, userController.getDashboardStats);

// Rating & Blocking
router.post('/rate', protect, userController.rateUser);
router.post('/block/:id', protect, userController.blockUser);

// Public profile fetching goes last
router.get('/:id', userController.getUserProfile);

module.exports = router;
