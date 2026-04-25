/**
 * app.js
 * Express application setup.
 * - Configures all middlewares (CORS, JSON parsing, etc.)
 * - Mounts all route modules
 * - Registers the global error handler (must be LAST)
 *
 * NOTE: This file does NOT start the server.
 * That happens in server.js, which imports this app.
 * This separation allows importing app in tests without starting the server.
 */

const express = require('express');
const cors = require('cors');
const path = require('path');
const cookieParser = require('cookie-parser');
const { CLIENT_URL } = require('./config/env');
const errorHandler = require('./middlewares/errorHandler');

// Route imports (we'll fill these in as we build each module)
const authRoutes = require('./routes/authRoutes');
const listingRoutes = require('./routes/listingRoutes');
const chatRoutes = require('./routes/chatRoutes');
const userRoutes = require('./routes/userRoutes');
const reportRoutes = require('./routes/reportRoutes');

const app = express();

// ─────────────────────────────────────────────
// CORE MIDDLEWARES
// ─────────────────────────────────────────────

// STEP 2: Fix Backend CORS (CRITICAL) - Prevent generic wildcards, but dynamically accept developer ports.
app.use(
  cors({
    origin: function (origin, callback) {
      // Allow local development domains natively, and gracefully allow "null" (file:///) to avoid server crash logs
      if (!origin || origin === 'null' || origin.startsWith('http://localhost') || origin.startsWith('http://127.0.0.1')) {
        callback(null, true);
      } else {
        // Disallow politely instead of throwing an aggressive Error stack trace
        callback(null, false);
      }
    },
    credentials: true, // Needed if using cookies for JWT
  })
);

// Parse incoming JSON request bodies
app.use(express.json());

// Parse incoming HTTP Cookies (crucial for read-only JWTs)
app.use(cookieParser());

// Parse URL-encoded form data (e.g. from HTML forms)
app.use(express.urlencoded({ extended: true }));

// Serve static images from the uploads directory
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// ─────────────────────────────────────────────
// HEALTH CHECK ROUTE
// ─────────────────────────────────────────────

// Simple ping endpoint to verify server is alive
app.get('/api/health', (req, res) => {
  res.json({ success: true, message: 'UniTrade API is running 🚀' });
});

// ─────────────────────────────────────────────
// ROUTE MOUNTING
// ─────────────────────────────────────────────

app.use('/api/auth', authRoutes);
app.use('/api/listings', listingRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/users', userRoutes);
app.use('/api/reports', reportRoutes);

// ─────────────────────────────────────────────
// 404 HANDLER (Unknown routes)
// ─────────────────────────────────────────────

app.use((req, res) => {
  res.status(404).json({ success: false, message: `Route ${req.originalUrl} not found` });
});

// ─────────────────────────────────────────────
// GLOBAL ERROR HANDLER (must be last middleware)
// ─────────────────────────────────────────────

app.use(errorHandler);

module.exports = app;
