// Shared setup for the API tests.
// Tests use a separate database, "opstrack_test", on the same cluster as MONGO_URI
// (or on MONGO_URI_TEST if set). The dbName option overrides any database name in
// the URI, so the tests can never touch the real data.
const path = require('path');

require('dotenv').config({ path: path.resolve(__dirname, '../.env'), quiet: true });
// Tokens only need to be consistent within a test run
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-only-secret';

const mongoose = require('mongoose');
const request = require('supertest');
const app = require('../src/app');
const User = require('../src/models/User');

const TEST_DB = 'opstrack_test';

async function clearTestDb() {
  // Safety check: never empty anything but the test database
  if (mongoose.connection.name !== TEST_DB) {
    throw new Error(`Refusing to clear database "${mongoose.connection.name}"`);
  }
  await Promise.all(Object.values(mongoose.connection.collections).map((c) => c.deleteMany({})));
}

async function connectTestDb() {
  const uri = process.env.MONGO_URI_TEST || process.env.MONGO_URI;
  if (!uri) {
    throw new Error('Set MONGO_URI (or MONGO_URI_TEST) in server/.env to run the tests');
  }
  await mongoose.connect(uri, { dbName: TEST_DB });
  // Wait for the indexes, e.g. the unique email index the duplicate test relies on
  await Promise.all(Object.values(mongoose.models).map((model) => model.init()));
  await clearTestDb();
}

async function closeTestDb() {
  await clearTestDb();
  await mongoose.disconnect();
}

// Creates a user directly in the database (like the seed script) and logs in.
// Returns the user's id and a token.
async function createUserAndLogin({ name, email, role = 'engineer', password = 'password123' }) {
  const user = await User.create({ name, email, password, role });
  const res = await request(app).post('/api/auth/login').send({ email, password });
  return { id: user.id, token: res.body.token };
}

module.exports = { app, connectTestDb, closeTestDb, createUserAndLogin };
