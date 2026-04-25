/**
 * Conversation.js — Mongoose Model
 *
 * A Conversation represents a chat thread between two users,
 * usually initiated in the context of a specific listing.
 */

const mongoose = require('mongoose');

const conversationSchema = new mongoose.Schema(
  {
    participants: {
      type: [
        {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'User',
        },
      ],
      validate: [
        (val) => val.length === 2,
        'A conversation must have exactly two participants',
      ],
    },
    listing: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Listing',
      required: true,
    },
    lastMessage: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Message',
    },
    unreadCount: {
      type: Map,
      of: Number, // Keys are user IDs, Values are unread message counts
      default: {},
    },
  },
  {
    timestamps: true,
  }
);

// Index for efficiently fetching a user's conversations
conversationSchema.index({ participants: 1 });
conversationSchema.index({ listing: 1 });

module.exports = mongoose.model('Conversation', conversationSchema);
