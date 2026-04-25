/**
 * server.js
 * Application entry point.
 * 
 * Responsibilities:
 * 1. Load the Express app from app.js
 * 2. Connect to MongoDB
 * 3. Create an HTTP server (wrapping Express)
 * 4. Attach Socket.io to the HTTP server
 * 5. Start listening on the configured PORT
 *
 * Why wrap Express in http.createServer()?
 * Socket.io requires a raw HTTP server to attach to.
 * Express alone doesn't expose that — http.createServer() does.
 */

const http = require('http');
const { Server } = require('socket.io');
const app = require('./app');
const connectDB = require('./config/db');
const { PORT, CLIENT_URL } = require('./config/env');
const chatSocket = require('./sockets/chatSocket');

// Create the raw HTTP server from Express app
const server = http.createServer(app);

// Attach Socket.io to the HTTP server
const io = new Server(server, {
  cors: {
    origin: function (origin, callback) {
      if (!origin || origin === 'null' || origin.startsWith('http://localhost') || origin.startsWith('http://127.0.0.1')) {
        callback(null, true);
      } else {
        callback(null, false);
      }
    },
    methods: ['GET', 'POST'],
    credentials: true,
  },
});

// Register all Socket.io event handlers
chatSocket(io);

// Connect to DB, then start listening
const startServer = async () => {
  await connectDB();

  server.listen(PORT, () => {
    console.log(`🚀 UniTrade server running on port ${PORT}`);
    console.log(`🌐 Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log(`📡 Socket.io ready`);
  });
};

startServer();
