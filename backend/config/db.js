const mongoose = require('mongoose');

/**
 * Connects to MongoDB Atlas using Mongoose.
 * Throws an explicit error if MONGODB_URI is missing or the connection fails.
 */
async function connectDB(uri = process.env.MONGODB_URI) {
  if (!uri || typeof uri !== 'string' || !uri.trim()) {
    throw new Error('MONGODB_URI is not defined. Please configure it in backend/.env.');
  }

  try {
    const conn = await mongoose.connect(uri.trim(), {
      serverSelectionTimeoutMS: 5000,
    });
    console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
    return conn;
  } catch (error) {
    console.error(`MongoDB connection failed: ${error.message}`);
    throw error;
  }
}

module.exports = connectDB;
