const AppError = require('../utils/AppError');

// Checks part of the request (body by default, or query) against a zod schema.
// On failure it responds 400 with one entry per problem. On success the cleaned data
// (trimmed, converted, defaults applied) replaces the original, so controllers only
// ever see validated input.
function validate(schema, source = 'body') {
  return (req, res, next) => {
    const result = schema.safeParse(req[source] ?? {});
    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      }));
      return next(new AppError(400, 'Validation failed', details));
    }

    if (source === 'query') {
      // Express 5 makes req.query read-only, so validated query values go here instead
      req.validatedQuery = result.data;
    } else {
      req[source] = result.data;
    }
    next();
  };
}

module.exports = validate;
