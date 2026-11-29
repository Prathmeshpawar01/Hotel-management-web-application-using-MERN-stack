import crypto from 'node:crypto';
import { env } from '../config/env.js';
import ApiError from '../utils/ApiError.js';

/**
 * CSRF protection using the "double-submit token" pattern.
 *
 * 1. GET /api/auth/csrf gives the browser a random token, both in a cookie and in the response body.
 * 2. For every POST/PUT/PATCH/DELETE, the frontend copies the token into the X-CSRF-Token header.
 * 3. This middleware rejects the request unless the header matches the cookie.
 *
 * Another website can make the browser send our cookies, but it cannot read the token,
 * so it cannot set the matching header.
 */
export const CSRF_COOKIE = 'csrfToken';
const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);
const TOKEN_PATTERN = /^[a-f0-9]{64}$/;

export function issueCsrfToken(req, res) {
  let token = req.cookies?.[CSRF_COOKIE];

  if (!token || !TOKEN_PATTERN.test(token)) {
    token = crypto.randomBytes(32).toString('hex');
    res.cookie(CSRF_COOKIE, token, {
      httpOnly: false,
      secure: env.COOKIE_SECURE,
      sameSite: 'lax',
      path: '/',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
  }

  res.json({ success: true, data: { csrfToken: token } });
}

export function csrfProtect(req, _res, next) {
  if (SAFE_METHODS.has(req.method)) return next();

  const cookieToken = req.cookies?.[CSRF_COOKIE];
  const headerToken = req.get('X-CSRF-Token');

  const valid =
    typeof cookieToken === 'string' &&
    typeof headerToken === 'string' &&
    cookieToken.length === headerToken.length &&
    crypto.timingSafeEqual(Buffer.from(cookieToken), Buffer.from(headerToken));

  if (!valid) {
    return next(new ApiError(403, 'Security check failed. Refresh the page and try again.', 'CSRF_INVALID'));
  }
  next();
}
