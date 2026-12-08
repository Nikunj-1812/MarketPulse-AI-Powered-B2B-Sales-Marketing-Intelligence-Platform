import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';

const isTest = env.NODE_ENV === 'test';

function buildLimiter({ windowMs, limit, message }) {
  return rateLimit({
    windowMs,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: {
      success: false,
      error: {
        code: 'RATE_LIMITED',
        message,
      },
    },
  });
}

export const apiRateLimiter = buildLimiter({
  windowMs: 15 * 60 * 1000,
  limit: isTest ? 10000 : 600,
  message: 'Too many requests. Please wait before retrying.',
});

export const authRateLimiter = buildLimiter({
  windowMs: 15 * 60 * 1000,
  limit: isTest ? 5000 : 40,
  message: 'Too many authentication attempts. Please try again shortly.',
});

export const trackerRateLimiter = buildLimiter({
  windowMs: 5 * 60 * 1000,
  limit: isTest ? 5000 : 180,
  message: 'Too many tracking events from this client.',
});

export const sensitiveWriteRateLimiter = buildLimiter({
  windowMs: 15 * 60 * 1000,
  limit: isTest ? 5000 : 120,
  message: 'Too many administrative or bulk requests. Please try again shortly.',
});

export { buildLimiter };
