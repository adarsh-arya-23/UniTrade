/**
 * chatController.js
 *
 * HTTP endpoints to load chat history.
 * Real-time messaging itself happens via Socket.io,
 * but initial history loading relies on these REST endpoints.
 */

const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const { sendSuccess, sendError } = require('../utils/apiResponse');

// ─────────────────────────────────────────────
// POST /api/chat/initiate
// Protected
// Initiates or finds an existing conversation for a listing
// ─────────────────────────────────────────────
const initiateConversation = async (req, res, next) => {
  try {
    const { receiverId, listingId } = req.body;
    const senderId = req.user._id;

    if (senderId.toString() === receiverId) {
      return sendError(res, 'You cannot chat with yourself', 400);
    }

    // Check if conversation already exists between these users for this listing
    let conversation = await Conversation.findOne({
      participants: { $all: [senderId, receiverId] },
      listing: listingId,
    }).populate('participants', 'name avatar');

    // If it doesn't exist, create it
    if (!conversation) {
      conversation = await Conversation.create({
        participants: [senderId, receiverId],
        listing: listingId,
      });
      // Populate new conversation to match expected response format
      conversation = await Conversation.findById(conversation._id)
        .populate('participants', 'name avatar')
        .populate('listing', 'title images price');
    } else {
      // Ensure listing details are embedded
      conversation = await Conversation.findById(conversation._id)
        .populate('participants', 'name avatar')
        .populate('listing', 'title images price');
    }

    return sendSuccess(res, 'Conversation ready', { conversation });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────
// GET /api/chat/conversations
// Protected
// Gets all conversations for the logged-in user
// ─────────────────────────────────────────────
const getMyConversations = async (req, res, next) => {
  try {
    const conversations = await Conversation.find({
      participants: req.user._id,
    })
      .populate('participants', 'name avatar')
      .populate('listing', 'title status images')
      .populate('lastMessage')
      .sort({ updatedAt: -1 }); // Most recently active chats first

    return sendSuccess(res, 'Conversations fetched', { conversations });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────
// GET /api/chat/:conversationId/messages
// Protected
// Gets message history for a specific conversation
// ─────────────────────────────────────────────
const getMessages = async (req, res, next) => {
  try {
    const { conversationId } = req.params;

    // Verify user is part of the conversation
    const conversation = await Conversation.findById(conversationId);
    if (!conversation) {
      return sendError(res, 'Conversation not found', 404);
    }

    if (!conversation.participants.includes(req.user._id)) {
      return sendError(res, 'Access denied', 403);
    }

    const messages = await Message.find({ conversationId }).sort({ createdAt: 1 });

    return sendSuccess(res, 'Messages fetched', { messages });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  initiateConversation,
  getMyConversations,
  getMessages,
};
