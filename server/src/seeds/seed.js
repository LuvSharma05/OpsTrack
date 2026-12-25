// Creates the admin account from .env. Run with: npm run seed
// Safe to run more than once: an existing account is left alone.
require('dotenv').config({ quiet: true });

const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');

async function seedAdmin() {
  const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;

  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
    throw new Error('ADMIN_EMAIL and ADMIN_PASSWORD must be set in .env');
  }
  if (ADMIN_PASSWORD.length < 8) {
    throw new Error('ADMIN_PASSWORD must be at least 8 characters');
  }

  await connectDB(process.env.MONGO_URI);

  // The admin's email and password are never printed
  const existing = await User.findOne({ email: ADMIN_EMAIL.trim().toLowerCase() });
  if (existing) {
    if (existing.role === 'admin') {
      console.log('Admin account already exists. Nothing to do.');
    } else {
      console.log('A non-admin user already uses ADMIN_EMAIL. It was not changed; use another email.');
      process.exitCode = 1;
    }
    return;
  }

  await User.create({
    name: ADMIN_NAME || 'Admin',
    email: ADMIN_EMAIL,
    password: ADMIN_PASSWORD, // hashed by the User model's pre-save hook
    role: 'admin',
  });
  console.log('Admin account created.');
}

seedAdmin()
  .catch((err) => {
    console.error('Seed failed:', err.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
