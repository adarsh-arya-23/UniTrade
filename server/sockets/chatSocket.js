/**
 * chatSocket.js
 *
 * Real-time event handling for the Socket.io server.
 * Includes JWT connection middleware and live chat broadcasting.
 */

const { verifyAccessToken } = require('../services/tokenService');
const User = require('../models/User');
const Message = require('../models/Message');
const Conversation = require('../models/Conversation');

const chatSocket = (io) => {
  // ─────────────────────────────────────────────
  // Middleware: Authenticate Socket Connection
  // ─────────────────────────────────────────────
  io.use(async (socket, next) => {
    try {
      // The token is usually passed in the handshake auth object by the client
      // e.g., const socket = io(URL, { auth: { token: 'JWT_HERE' } });
      const token = socket.handshake.auth.token;

      if (!token) {
        return next(new Error('Authentication error: Token missing'));
      }

      // Verify JWT
      const decoded = verifyAccessToken(token);
      
      // Fetch user to ensure they are active
      const user = await User.findById(decoded.id).select('name isActive');
      
      if (!user || !user.isActive) {
        return next(new Error('Authentication error: User inactive or missing'));
      }

      // Attach user info to the socket instance for use inside events
      socket.user = user;
      next();
    } catch (error) {
      console.error('Socket auth failed:', error.message);
      next(new Error('Authentication error: Invalid or expired token'));
    }
  });

  // ─────────────────────────────────────────────
  // Event Handlers
  // ─────────────────────────────────────────────
  io.on('connection', (socket) => {
    console.log(`🔌 Socket connected: ${socket.id} (User: ${socket.user.name})`);

    /**
     * Join Room
     * When a user clicks a conversation, they join a socket room specific to that Conversation ID.
     * This isolates events so messages are only broadcast to people in that chat.
     */
    socket.on('join_room', (conversationId) => {
      socket.join(conversationId);
      console.log(`👥 User ${socket.user.name} joined room: ${conversationId}`);
    });

    /**
     * Typing Indicator
     * Client emits 'typing', server broadcasts it to the room.
     */
    socket.on('typing', ({ conversationId, isTyping }) => {
      socket.to(conversationId).emit('user_typing', {
        userId: socket.user._id,
        name: socket.user.name,
        isTyping,
      });
    });

    /**
     * Send Message
     * 1. Broadcasts message instantly to the room
     * 2. Saves message to MongoDB
     * 3. Updates Conversation's lastMessage pointer
     */
    socket.on('send_message', async (data) => {
      const { conversationId, text } = data;

      try {
        // Save to DB
        const message = await Message.create({
          conversationId,
          sender: socket.user._id,
          text,
        });

        // Update conversation with lastMessage pointer and update 'updatedAt'
        await Conversation.findByIdAndUpdate(conversationId, {
          lastMessage: message._id,
          // Unread counts logic could go here later if needed
        });

        // Prepare populated message object to broadcast
        const populatedMessage = await Message.findById(message._id)
          .populate('sender', 'name avatar');

        // Broadcast to everyone in the room EXCEPT the sender
        socket.to(conversationId).emit('receive_message', populatedMessage);
        
        // Also emit back an acknowledgement to the sender if requested,
        // or the client can just optimistically append their own text.
        socket.emit('message_sent', populatedMessage);

      } catch (error) {
        console.error('Failed to save message:', error);
        socket.emit('error', 'Message failed to send');
      }
    });

    socket.on('disconnect', () => {
      console.log(`🔌 Socket disconnected: ${socket.id} (User: ${socket.user?.name})`);
    });
  });
};

module.exports = chatSocket;
