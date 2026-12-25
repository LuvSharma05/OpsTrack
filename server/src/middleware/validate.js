const AppError = require('../utils/AppError');

// Checks req.body against a zod schema. On failure it responds 400 with one entry
// per problem; on success req.body is replaced with the cleaned data (trimmed,
// unknown keys removed), so controllers only ever see validated input.
function validate(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body ?? {});
    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      }));
      return next(new AppError(400, 'Validation failed', details));
    }
    req.body = result.data;
    next();
  };
}

module.exports = validate;
