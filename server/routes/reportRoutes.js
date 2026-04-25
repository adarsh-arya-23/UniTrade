/**
 * reportRoutes.js
 *
 * Base path: /api/reports
 */

const express = require('express');
const router = express.Router();
const reportController = require('../controllers/reportController');
const { protect } = require('../middlewares/authMiddleware');

router.post('/', protect, reportController.createReport);

module.exports = router;
