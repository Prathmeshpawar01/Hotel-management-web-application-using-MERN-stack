import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';

const jsonHandler = (_req, res, _next, options) =>
  res.status(options.statusCode).json({ success: false, code: 'RATE_LIMITED', message: options.message });

const common = {
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: jsonHandler,
  skip: () => env.NODE_ENV === 'test', // automated tests send many requests quickly
};

/** General limit for the whole API: 500 requests per 15 minutes per IP address. */
export const apiLimiter = rateLimit({
  ...common,
  windowMs: 15 * 60 * 1000,
  limit: 500,
  message: 'Too many requests. Please wait a few minutes and try again.',
});

/** Strict limit for login and registration: 10 failed attempts per 15 minutes per IP address. */
export const authLimiter = rateLimit({
  ...common,
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  message: 'Too many attempts. Please wait 15 minutes and try again.',
});

/**
 * Limit for AI features: 20 requests per 10 minutes per IP address.
 * Every AI request costs money, so this protects the hotel's API budget from abuse.
 */
export const aiLimiter = rateLimit({
  ...common,
  windowMs: 10 * 60 * 1000,
  limit: 20,
  message: 'You have sent a lot of questions. Please wait a few minutes before asking again.',
});
