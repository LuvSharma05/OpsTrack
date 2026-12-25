const jwt = require('jsonwebtoken');

// Creates a signed JWT. The payload holds only the user id (sub) and role;
// never put secrets or the password hash in a token, because anyone can decode it.
function signToken(user) {
  return jwt.sign({ sub: user.id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '1d',
  });
}

module.exports = { signToken };
