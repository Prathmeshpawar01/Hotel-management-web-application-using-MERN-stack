import mongoose from 'mongoose';
import { env } from '../config/env.js';
import ApiError from '../utils/ApiError.js';

/**
 * The single place where errors become HTTP responses.
 * Every response has the shape { success: false, message, code, errors? }.
 * Unexpected errors return a generic message so internal details never leak.
 */
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, _next) {
  let statusCode = 500;
  let message = 'Something went wrong on the server. Please try again.';
  let code = 'SERVER_ERROR';
  let errors;

  if (err instanceof ApiError) {
    ({ statusCode, message, code } = err);
    errors = err.details;
  } else if (err.type === 'entity.parse.failed') {
    statusCode = 400;
    message = 'The request body is not valid JSON.';
    code = 'INVALID_JSON';
  } else if (err.type === 'entity.too.large') {
    statusCode = 413;
    message = 'The request is too large.';
    code = 'PAYLOAD_TOO_LARGE';
  } else if (err instanceof mongoose.Error.ValidationError) {
    statusCode = 400;
    message = 'Please correct the highlighted fields.';
    code = 'VALIDATION_ERROR';
    errors = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
  } else if (err instanceof mongoose.Error.CastError) {
    statusCode = 400;
    message = `Invalid value for ${err.path}.`;
    code = 'INVALID_ID';
  } else if (err.code === 11000) {
    statusCode = 409;
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    message = field === 'email' ? 'An account with this email already exists.' : `This ${field} is already in use.`;
    code = 'DUPLICATE';
    errors = [{ field, message }];
  }

  if (statusCode >= 500) console.error(err);

  res.status(statusCode).json({
    success: false,
    message,
    code,
    ...(errors && { errors }),
    ...(env.NODE_ENV === 'development' && statusCode >= 500 && { stack: err.stack }),
  });
}
