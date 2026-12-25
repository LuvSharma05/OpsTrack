// Load .env before anything reads process.env
require('dotenv').config({ quiet: true });

const app = require('./app');
const connectDB = require('./config/db');

const REQUIRED_ENV = ['MONGO_URI', 'JWT_SECRET'];

async function start() {
  // Fail fast with a clear message. Only the names are printed, never the values.
  const missing = REQUIRED_ENV.filter((name) => !process.env[name]);
  if (missing.length > 0) {
    console.error(`Missing environment variables: ${missing.join(', ')}`);
    process.exit(1);
  }

  try {
    await connectDB(process.env.MONGO_URI);
  } catch (err) {
    console.error('Could not connect to MongoDB:', err.message);
    process.exit(1);
  }

  const port = process.env.PORT || 5000;
  app.listen(port, () => {
    console.log(`Server listening on port ${port}`);
  });
}

start();
