const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AppError = require('../utils/AppError');

// Requires a valid "Authorization: Bearer <token>" header and puts the user on req.user.
// The user is loaded from the database on every request, so a deleted user or a
// changed role takes effect immediately instead of when the token expires.
async function protect(req, res, next) {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  if (scheme !== 'Bearer' || !token) {
    throw new AppError(401, 'Authentication required');
  }

  // Throws JsonWebTokenError or TokenExpiredError, which the error handler turns into 401
  const payload = jwt.verify(token, process.env.JWT_SECRET);

  const user = await User.findById(payload.sub);
  if (!user) {
    throw new AppError(401, 'User no longer exists');
  }

  req.user = user;
  next();
}

module.exports = protect;
