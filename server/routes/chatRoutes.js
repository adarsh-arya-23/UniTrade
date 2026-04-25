/**
 * chatRoutes.js
 *
 * Base path: /api/chat
 */

const express = require('express');
const router = express.Router();
const chatController = require('../controllers/chatController');
const { protect } = require('../middlewares/authMiddleware');

// All chat routes are strictly protected
router.use(protect);

router.post('/initiate', chatController.initiateConversation);
router.get('/conversations', chatController.getMyConversations);
router.get('/:conversationId/messages', chatController.getMessages);

module.exports = router;
