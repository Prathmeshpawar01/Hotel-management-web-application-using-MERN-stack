import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export const AUTH_COOKIE = 'token';
const MAX_AGE_MS = env.JWT_EXPIRES_DAYS * 24 * 60 * 60 * 1000;

function baseCookieOptions() {
  return {
    httpOnly: true, // JavaScript in the browser cannot read this cookie
    secure: env.COOKIE_SECURE, // HTTPS only in production
    sameSite: 'lax', // not sent with cross-site form posts
    path: '/',
  };
}

/** The token only stores the user id. The role is read fresh from the database on every request. */
export function signToken(userId) {
  return jwt.sign({ sub: String(userId) }, env.JWT_SECRET, {
    algorithm: 'HS256',
    expiresIn: `${env.JWT_EXPIRES_DAYS}d`,
  });
}

export function verifyToken(token) {
  return jwt.verify(token, env.JWT_SECRET, { algorithms: ['HS256'] });
}

export function setAuthCookie(res, userId) {
  res.cookie(AUTH_COOKIE, signToken(userId), { ...baseCookieOptions(), maxAge: MAX_AGE_MS });
}

export function clearAuthCookie(res) {
  res.clearCookie(AUTH_COOKIE, baseCookieOptions());
}
