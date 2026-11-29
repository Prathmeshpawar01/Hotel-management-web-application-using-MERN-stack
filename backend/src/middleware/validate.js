import ApiError from '../utils/ApiError.js';

/**
 * Checks request data against a Zod schema.
 * - source "body" (default): req.body is replaced with the cleaned data
 *   (trimmed strings, unknown fields such as "role" removed).
 * - source "query": the cleaned data is stored in req.validatedQuery
 *   (Express 5 does not allow replacing req.query).
 * On failure, responds 400 with a list of { field, message }.
 */
export function validate(schema, source = 'body') {
  return (req, _res, next) => {
    const input = source === 'query' ? req.query : (req.body ?? {});
    const result = schema.safeParse(input);

    if (!result.success) {
      const errors = result.error.issues.map((issue) => ({
        field: issue.path.join('.') || source,
        message: issue.message,
      }));
      const message = source === 'query' ? 'Some search filters are not valid.' : 'Please correct the highlighted fields.';
      return next(new ApiError(400, message, 'VALIDATION_ERROR', errors));
    }

    if (source === 'query') req.validatedQuery = result.data;
    else req.body = result.data;
    next();
  };
}
