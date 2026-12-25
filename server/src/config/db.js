const mongoose = require('mongoose');

// Connects to MongoDB. The URI is never logged because it contains credentials.
async function connectDB(uri) {
  if (!uri) {
    throw new Error('MONGO_URI is not set');
  }
  await mongoose.connect(uri);
  console.log('MongoDB connected');
}

module.exports = connectDB;
