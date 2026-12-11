import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { AppError } from '../shared/errors/AppError.js';
import { User } from '../modules/users/user.model.js';
import { UserSession } from '../modules/auth/session.model.js';
import { ROLES } from './rbac.middleware.js';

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

export function getStatusRejectionDetails(status) {
  switch (status) {
    case 'Pending Approval':
      return {
        message:
          'Your registration is awaiting Administrator approval. You will be notified once reviewed.',
        code: 'ACCOUNT_PENDING_APPROVAL',
      };
    case 'Approved – Awaiting Activation':
      return {
        message:
          'Your account has been approved and is awaiting activation via your activation link.',
        code: 'ACCOUNT_AWAITING_ACTIVATION',
      };
    case 'Rejected':
      return {
        message:
          'Your registration application was not approved. Please contact an administrator for details.',
        code: 'ACCOUNT_REJECTED',
      };
    case 'Suspended':
      return {
        message:
          'Your account is currently suspended. Please contact your administrator.',
        code: 'ACCOUNT_SUSPENDED',
      };
    default:
      return {
        message:
          'Your account is currently deactivated. Please contact an administrator.',
        code: 'ACCOUNT_DISABLED',
      };
  }
}

export async function verifyAccessTokenSession(token) {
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

  const isExemptAdminPending =
    user.role === ROLES.ADMIN &&
    (user.status === 'Pending Approval' || user.status === 'Approved – Awaiting Activation');

  if (user.status !== 'Active' && !isExemptAdminPending) {
    const { message, code } = getStatusRejectionDetails(user.status);
    throw new AppError(message, 403, code);
  }

  if (typeof payload.tokenVersion === 'number' && payload.tokenVersion !== user.tokenVersion) {
    throw new AppError(
      'Your session is no longer valid. Please sign in again.',
      401,
      'SESSION_REVOKED'
    );
  }

  if (payload.sid) {
    const session = await UserSession.findOne({ sessionId: payload.sid }).lean();
    if (!session || session.revokedAt) {
      throw new AppError(
        'This session has been revoked. Please sign in again.',
        401,
        'SESSION_REVOKED'
      );
    }
  }

  return { user, sessionId: payload.sid || null };
}

export async function verifyAccessTokenAndUser(token) {
  const { user } = await verifyAccessTokenSession(token);
  return user;
}

export async function requireAuth(req, _res, next) {
  try {
    const token = extractTokenFromRequest(req);
    if (!token) {
      throw new AppError('Authentication required.', 401, 'UNAUTHENTICATED');
    }

    const { user, sessionId } = await verifyAccessTokenSession(token);
    req.user = user;
    req.sessionId = sessionId;
    return next();
  } catch (err) {
    return next(err);
  }
}

export async function optionalAuth(req, _res, next) {
  try {
    const token = extractTokenFromRequest(req);
    if (token) {
      const { user, sessionId } = await verifyAccessTokenSession(token);
      req.user = user;
      req.sessionId = sessionId;
    }
  } catch {
    // Ignore invalid optional tokens on public endpoints
  }
  return next();
}
