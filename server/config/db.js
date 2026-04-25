/**
 * db.js
 * Establishes connection to MongoDB using Mongoose.
 * Called once at server startup from server.js.
 * Exits the process if the connection fails — no point running the server without a DB.
 */

const mongoose = require('mongoose');
const { MONGO_URI } = require('./env');

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(MONGO_URI);
    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`❌ MongoDB Connection Error: ${error.message}`);
    process.exit(1); // Exit with failure code
  }
};

module.exports = connectDB;
