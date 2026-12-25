// An error we throw on purpose, carrying the HTTP status code to send.
// The central error handler turns it into a JSON response.
class AppError extends Error {
  constructor(statusCode, message, details) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    if (details) {
      this.details = details;
    }
  }
}

module.exports = AppError;
