const AppError = require('../utils/AppError');

// Runs when no route matched the request
function notFound(req, res, next) {
  next(new AppError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

// Central error handler: every error ends up here and leaves as the same JSON shape:
// { "error": { "message": "...", "details": [...] } }
// Express recognises it as an error handler because it takes four arguments.
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  let status = err.statusCode || err.status || 500;
  let message = err.message;
  let details = err.details;

  if (err.name === 'CastError') {
    // e.g. /api/incidents/not-a-valid-id
    status = 400;
    message = `Invalid ${err.path}`;
  } else if (err.code === 11000) {
    // MongoDB duplicate key, e.g. an email that is already registered
    const field = Object.keys(err.keyValue || {})[0] || 'Value';
    status = 409;
    message = `${field} already exists`;
  } else if (err.name === 'ValidationError') {
    // Mongoose schema validation (zod normally catches bad input first)
    status = 400;
    message = 'Validation failed';
    details = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
  } else if (err.name === 'TokenExpiredError') {
    status = 401;
    message = 'Token expired';
  } else if (err.name === 'JsonWebTokenError') {
    status = 401;
    message = 'Invalid token';
  } else if (err.type === 'entity.parse.failed') {
    // Request body is not valid JSON
    status = 400;
    message = 'Malformed JSON in request body';
  }

  if (status >= 500) {
    // Log the real error for us, but never send internals to the client
    console.error(err);
    message = 'Internal server error';
    details = undefined;
  }

  res.status(status).json({ error: { message, ...(details && { details }) } });
}

module.exports = { notFound, errorHandler };
