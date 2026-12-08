import { env } from '../config/env.js';
import { AppError } from '../shared/errors/AppError.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

export function csrfProtectionMiddleware(req, _res, next) {
  if (SAFE_METHODS.has(req.method)) {
    return next();
  }

  const hasCookieToken = Boolean(req.cookies?.[env.COOKIE_NAME]);
  const hasBearerHeader =
    typeof req.headers.authorization === 'string' &&
    req.headers.authorization.startsWith('Bearer ');

  // CSRF only applies when ambient browser cookies are used without explicit Bearer auth
  if (!hasCookieToken || hasBearerHeader) {
    return next();
  }

  const origin = req.headers.origin;
  if (origin && !env.allowedOrigins.includes(origin)) {
    return next(
      new AppError(
        'Cross-origin cookie request blocked by CSRF protection',
        403,
        'CSRF_REJECTED'
      )
    );
  }

  const customHeader = req.headers['x-requested-with'];
  if (origin && customHeader !== 'MarketPulseClient') {
    return next(
      new AppError(
        'Missing required X-Requested-With security header',
        403,
        'CSRF_HEADER_REQUIRED'
      )
    );
  }

  return next();
}
