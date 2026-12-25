const User = require('../models/User');
const AppError = require('../utils/AppError');
const { signToken } = require('../utils/token');

// POST /api/auth/register: public, always creates an engineer
async function register(req, res) {
  const { name, email, password } = req.body;
  // The role is set here, not taken from the request. A duplicate email fails on the
  // unique index and the error handler answers 409.
  const user = await User.create({ name, email, password, role: 'engineer' });
  res.status(201).json({ token: signToken(user), user });
}

// POST /api/auth/login
async function login(req, res) {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select('+password');

  // Same message for "no such user" and "wrong password", so the API does not
  // reveal which emails are registered
  if (!user || !(await user.comparePassword(password))) {
    throw new AppError(401, 'Invalid email or password');
  }

  res.json({ token: signToken(user), user });
}

// GET /api/auth/me: the logged-in user, set by the protect middleware
function me(req, res) {
  res.json({ user: req.user });
}

module.exports = { register, login, me };
