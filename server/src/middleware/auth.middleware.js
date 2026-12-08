import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { AppError } from '../shared/errors/AppError.js';
import { User } from '../modules/users/user.model.js';

export function extractTokenFromRequest(req) {
  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    if (token) return token;
  }

  const cookieToken = req.cookies?.[env.COOKIE_NAME];
  if (typeof cookieToken === 'string' && cookieToken.trim()) {
    return cookieToken.trim();
  }

  return null;
}

export async function verifyAccessTokenAndUser(token) {
  let payload;
  try {
    payload = jwt.verify(token, env.JWT_SECRET);
  } catch {
    throw new AppError(
      'Invalid or expired authentication session. Please sign in again.',
      401,
      'UNAUTHENTICATED'
    );
  }

  const user = await User.findById(payload.sub);
  if (!user) {
    throw new AppError('Authenticated user account no longer exists.', 401, 'UNAUTHENTICATED');
  }

  if (user.status !== 'Active') {
    throw new AppError(
      'Your account has been deactivated. Contact an administrator.',
      403,
      'ACCOUNT_DISABLED'
    );
  }

  if (typeof payload.tokenVersion === 'number' && payload.tokenVersion !== user.tokenVersion) {
    throw new AppError(
      'Your session is no longer valid. Please sign in again.',
      401,
      'SESSION_REVOKED'
    );
  }

  return user;
}

export async function requireAuth(req, _res, next) {
  try {
    const token = extractTokenFromRequest(req);
    if (!token) {
      throw new AppError('Authentication required.', 401, 'UNAUTHENTICATED');
    }

    const user = await verifyAccessTokenAndUser(token);
    req.user = user;
    return next();
  } catch (err) {
    return next(err);
  }
}

export async function optionalAuth(req, _res, next) {
  try {
    const token = extractTokenFromRequest(req);
    if (token) {
      req.user = await verifyAccessTokenAndUser(token);
    }
  } catch {
    // Ignore invalid optional tokens on public endpoints
  }
  return next();
}
