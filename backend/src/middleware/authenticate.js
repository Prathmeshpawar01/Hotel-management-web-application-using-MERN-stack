import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import { AUTH_COOKIE, verifyToken } from '../utils/token.js';

/** Verifies the login cookie and returns the user, or throws a 401 ApiError. */
async function loadUserFromRequest(req) {
  const token = req.cookies?.[AUTH_COOKIE];
  if (!token) throw new ApiError(401, 'Please log in to continue.', 'NOT_AUTHENTICATED');

  let payload;
  try {
    payload = verifyToken(token);
  } catch {
    throw new ApiError(401, 'Your session has expired. Please log in again.', 'SESSION_EXPIRED');
  }

  const user = await User.findById(payload.sub).select('+passwordChangedAt');
  if (!user || !user.isActive) {
    throw new ApiError(401, 'Your account is not available. Please log in again.', 'NOT_AUTHENTICATED');
  }
  if (user.changedPasswordAfter(payload.iat)) {
    throw new ApiError(401, 'Your password was changed. Please log in again.', 'SESSION_EXPIRED');
  }
  return user;
}

/**
 * Requires a logged-in user and attaches it as req.user.
 * Express 5 forwards errors thrown in async middleware to the error handler.
 */
export async function authenticate(req, _res, next) {
  req.user = await loadUserFromRequest(req);
  next();
}

/**
 * Attaches req.user if a valid login cookie is present, but never blocks the request.
 * Used on public routes that show extra data to admins (e.g. inactive rooms).
 */
export async function optionalAuth(req, _res, next) {
  try {
    req.user = await loadUserFromRequest(req);
  } catch {
    req.user = undefined;
  }
  next();
}

/** True if the request comes from an admin who asked to include inactive records. */
export function wantsAdminView(req) {
  return req.user?.role === 'admin' && req.validatedQuery?.includeInactive === 'true';
}
