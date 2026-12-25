const AppError = require('../utils/AppError');

// Use after protect: authorize('admin') lets only admins through.
// 401 means "we don't know who you are"; 403 means "we know, and you're not allowed".
function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return next(new AppError(401, 'Authentication required'));
    }
    if (!roles.includes(req.user.role)) {
      return next(new AppError(403, 'You do not have permission to perform this action'));
    }
    next();
  };
}

module.exports = authorize;
