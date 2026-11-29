/**
 * An error with an HTTP status code and a message that is safe to show users.
 * Throw it anywhere; the central error handler turns it into a JSON response.
 */
export default class ApiError extends Error {
  constructor(statusCode, message, code = 'ERROR', details = undefined) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details; // optional list of { field, message }
  }
}
