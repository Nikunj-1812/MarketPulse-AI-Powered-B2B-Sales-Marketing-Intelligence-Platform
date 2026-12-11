import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../../config/env.js';
import { ROLES } from '../../middleware/rbac.middleware.js';
import { getStatusRejectionDetails } from '../../middleware/auth.middleware.js';
import { AppError } from '../../shared/errors/AppError.js';
import { sendTransactionalEmail } from '../../shared/email/email.service.js';
import { recordAuditLog } from '../audit/audit.service.js';
import { notifyRecipients } from '../notifications/notification.service.js';
import {
  deriveUsernameFromEmail,
  PUBLIC_SIGNUP_ROLES,
  User,
} from '../users/user.model.js';
import { UserSession } from './session.model.js';

const LOGIN_HISTORY_LIMIT = 20;

export function hashOneTimeToken(rawToken) {
  return crypto.createHash('sha256').update(String(rawToken)).digest('hex');
}

export function generateOneTimeToken(ttlMs = 48 * 60 * 60 * 1000) {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashOneTimeToken(rawToken);
  const expiresAt = new Date(Date.now() + ttlMs);
  return { rawToken, tokenHash, expiresAt };
}

export function signAccessToken(user, sessionId = null) {
  const payload = {
    sub: user._id.toString(),
    role: user.role,
    tokenVersion: user.tokenVersion || 0,
  };
  if (sessionId) {
    payload.sid = sessionId;
  }
  return jwt.sign(payload, env.JWT_SECRET, { expiresIn: env.JWT_EXPIRES_IN });
}

function appendLoginHistory(user, entry) {
  const next = [entry, ...(user.loginHistory || [])].slice(0, LOGIN_HISTORY_LIMIT);
  user.loginHistory = next;
}

export async function registerUser(
  {
    name,
    email,
    password,
    phone = '',
    companyName = '',
    jobTitle = '',
    department = '',
    registrationMessage = '',
    requestedRole = ROLES.SALES_REP,
    requestedRoleInfo = '',
    termsAccepted = true,
  },
  meta = {}
) {
  if (!termsAccepted) {
    throw new AppError(
      'You must accept the Terms and Privacy Policy to register.',
      400,
      'VALIDATION_ERROR'
    );
  }

  if (!PUBLIC_SIGNUP_ROLES.includes(requestedRole)) {
    throw new AppError(
      'Selected role is not available for public registration. Admin accounts cannot be self-registered.',
      400,
      'INVALID_REQUESTED_ROLE'
    );
  }

  const normalizedEmail = email.toLowerCase().trim();
  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    throw new AppError(
      'Unable to complete registration with the provided email address.',
      409,
      'CONFLICT'
    );
  }

  const passwordHash = await bcrypt.hash(password, env.BCRYPT_SALT_ROUNDS);

  // Public registration NEVER assigns privileged roles or Active status
  const user = await User.create({
    name,
    displayName: name,
    username: deriveUsernameFromEmail(normalizedEmail),
    email: normalizedEmail,
    passwordHash,
    role: ROLES.SALES_REP,
    requestedRole,
    status: 'Pending Approval',
    phone,
    companyName,
    jobTitle,
    department,
    registrationMessage,
    requestedRoleInfo: requestedRoleInfo || requestedRole,
    termsAcceptedAt: new Date(),
    emailVerified: false,
  });

  // Notify all active Admins of the new pending registration
  const admins = await User.find({ role: ROLES.ADMIN, status: 'Active' })
    .select('_id')
    .lean();

  if (admins.length > 0) {
    await notifyRecipients(
      admins.map((a) => a._id),
      {
        type: 'REGISTRATION_SUBMITTED',
        title: 'New registration pending approval',
        message: `${user.name} (${user.email}) submitted an account application${
          companyName ? ` for ${companyName}` : ''
        }.`,
        relatedEntityType: 'User',
        relatedEntityId: user._id,
        dedupeKey: `reg-submitted:${user._id}`,
      }
    );
  }

  await recordAuditLog({
    actor: null,
    action: 'REGISTRATION_SUBMITTED',
    targetUserId: user._id,
    targetLabel: `${user.name} (${user.email})`,
    requestId: meta.requestId || '',
    ip: meta.ip || '',
    metadata: { companyName, jobTitle, department, requestedRoleInfo },
  });

  return {
    pendingApproval: true,
    user: user.toJSON(),
    message:
      'Registration submitted. Your application is pending Administrator approval.',
  };
}

export async function loginUser({ email, password }, meta = {}) {
  const user = await User.findOne({ email: email.toLowerCase().trim() }).select(
    '+passwordHash'
  );

  if (!user) {
    throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
  }

  const isMatch = await bcrypt.compare(password, user.passwordHash);
  if (!isMatch) {
    appendLoginHistory(user, {
      at: new Date(),
      outcome: 'Failed',
      ip: meta.ip || '',
      userAgent: (meta.userAgent || '').slice(0, 200),
      note: 'Invalid password',
    });
    await user.save();
    throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
  }

  // Existing authorized Admin accounts bypass regular user signup approval/activation
  // ONLY after valid bcrypt password verification. Suspended/Deactivated/Rejected remain blocked.
  const isExemptExistingAdmin =
    user.role === ROLES.ADMIN &&
    (user.status === 'Pending Approval' || user.status === 'Approved – Awaiting Activation');

  if (user.status !== 'Active' && !isExemptExistingAdmin) {
    const { message, code } = getStatusRejectionDetails(user.status);
    appendLoginHistory(user, {
      at: new Date(),
      outcome: 'Failed',
      ip: meta.ip || '',
      userAgent: (meta.userAgent || '').slice(0, 200),
      note: `Blocked (${user.status})`,
    });
    await user.save();
    throw new AppError(message, 403, code);
  }

  if (isExemptExistingAdmin) {
    user.status = 'Active';
    user.emailVerified = true;
    if (!user.activatedAt) user.activatedAt = new Date();
  }

  if (!user.username) {
    user.username = deriveUsernameFromEmail(user.email);
  }

  const sessionId = crypto.randomUUID();
  await UserSession.create({
    sessionId,
    userId: user._id,
    userAgent: (meta.userAgent || '').slice(0, 200),
    ip: (meta.ip || '').slice(0, 64),
    lastActiveAt: new Date(),
    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
  });

  user.lastLoginAt = new Date();
  appendLoginHistory(user, {
    at: new Date(),
    outcome: 'Success',
    ip: meta.ip || '',
    userAgent: (meta.userAgent || '').slice(0, 200),
    note: 'Signed in',
  });
  await user.save();

  const accessToken = signAccessToken(user, sessionId);
  return { user: user.toJSON(), accessToken, sessionId };
}

export async function logoutSession(userId, sessionId) {
  if (userId && sessionId) {
    await UserSession.updateOne(
      { sessionId, userId, revokedAt: null },
      { $set: { revokedAt: new Date() } }
    );
  }
}

export async function activateAccount({ token, password }, meta = {}) {
  const tokenHash = hashOneTimeToken(token);

  const user = await User.findOne({ activationTokenHash: tokenHash }).select(
    '+activationTokenHash +activationTokenExpiresAt +passwordHash'
  );

  if (!user) {
    throw new AppError(
      'Activation link is invalid or has already been used.',
      400,
      'INVALID_ACTIVATION_TOKEN'
    );
  }

  if (user.status !== 'Approved – Awaiting Activation') {
    throw new AppError(
      'This account is not eligible for activation in its current status.',
      400,
      'ACCOUNT_NOT_ELIGIBLE_FOR_ACTIVATION'
    );
  }

  if (
    !user.activationTokenExpiresAt ||
    user.activationTokenExpiresAt.getTime() < Date.now()
  ) {
    throw new AppError(
      'Activation token has expired. Request a fresh activation link from an Administrator.',
      400,
      'ACTIVATION_TOKEN_EXPIRED'
    );
  }

  if (password) {
    user.passwordHash = await bcrypt.hash(password, env.BCRYPT_SALT_ROUNDS);
  }

  user.status = 'Active';
  user.emailVerified = true;
  user.activatedAt = new Date();
  user.activationTokenHash = null;
  user.activationTokenExpiresAt = null;
  user.tokenVersion = (user.tokenVersion || 0) + 1;
  await user.save();

  await notifyRecipients([user._id], {
    type: 'ACCOUNT_ACTIVATED',
    title: 'Account activated',
    message: `Your MarketPulse account (${user.role}) is now active. You may sign in.`,
    relatedEntityType: 'User',
    relatedEntityId: user._id,
    dedupeKey: `account-activated:${user._id}:${user.activatedAt.getTime()}`,
  });

  await recordAuditLog({
    actor: user,
    action: 'ACCOUNT_ACTIVATED',
    targetUserId: user._id,
    targetLabel: `${user.name} (${user.email})`,
    requestId: meta.requestId || '',
    ip: meta.ip || '',
  });

  return { user: user.toJSON(), message: 'Account activated successfully. You may now sign in.' };
}

export async function requestPasswordReset({ email }, meta = {}) {
  const user = await User.findOne({
    email: email.toLowerCase().trim(),
    status: 'Active',
  });

  let emailStatus = { delivered: false, reason: 'NO_ELIGIBLE_ACCOUNT' };

  if (user) {
    const { rawToken, tokenHash, expiresAt } = generateOneTimeToken(30 * 60 * 1000);
    user.resetTokenHash = tokenHash;
    user.resetTokenExpiresAt = expiresAt;
    await user.save();

    emailStatus = await sendTransactionalEmail({
      to: user.email,
      subject: 'MarketPulse Password Reset Request',
      template: 'password-reset',
      data: { name: user.name, token: rawToken },
    });

    await notifyRecipients([user._id], {
      type: 'PASSWORD_RESET_REQUESTED',
      title: 'Password reset requested',
      message: 'A password reset request was recorded for your account.',
      relatedEntityType: 'User',
      relatedEntityId: user._id,
      dedupeKey: `pwd-reset-req:${user._id}:${Date.now()}`,
    });

    await recordAuditLog({
      actor: user,
      action: 'PASSWORD_RESET_REQUESTED',
      targetUserId: user._id,
      targetLabel: `${user.name} (${user.email})`,
      requestId: meta.requestId || '',
      ip: meta.ip || '',
      metadata: { emailDelivered: emailStatus.delivered },
    });
  }

  return {
    message:
      'If an active account matches that email address, password reset instructions have been processed.',
    emailConfigured: emailStatus.reason !== 'EMAIL_PROVIDER_NOT_CONFIGURED',
  };
}

export async function resetPasswordWithToken({ token, newPassword }, meta = {}) {
  const tokenHash = hashOneTimeToken(token);
  const user = await User.findOne({ resetTokenHash: tokenHash }).select(
    '+resetTokenHash +resetTokenExpiresAt +passwordHash'
  );

  if (!user || !user.resetTokenExpiresAt || user.resetTokenExpiresAt.getTime() < Date.now()) {
    throw new AppError(
      'Password reset token is invalid or has expired.',
      400,
      'INVALID_RESET_TOKEN'
    );
  }

  user.passwordHash = await bcrypt.hash(newPassword, env.BCRYPT_SALT_ROUNDS);
  user.resetTokenHash = null;
  user.resetTokenExpiresAt = null;
  user.tokenVersion = (user.tokenVersion || 0) + 1;
  await user.save();

  await UserSession.updateMany(
    { userId: user._id, revokedAt: null },
    { $set: { revokedAt: new Date() } }
  );

  await recordAuditLog({
    actor: user,
    action: 'PASSWORD_RESET_COMPLETED',
    targetUserId: user._id,
    targetLabel: `${user.name} (${user.email})`,
    requestId: meta.requestId || '',
    ip: meta.ip || '',
  });

  return { message: 'Password reset successfully. Please sign in with your new password.' };
}

export async function updateProfile(userId, updates, meta = {}) {
  const allowedFields = {};
  for (const key of ['name', 'displayName', 'phone', 'location', 'bio', 'jobTitle', 'department']) {
    if (updates[key] !== undefined) {
      allowedFields[key] = updates[key];
    }
  }

  const user = await User.findByIdAndUpdate(
    userId,
    { $set: allowedFields },
    { returnDocument: 'after', runValidators: true }
  );

  if (!user) {
    throw new AppError('User not found.', 404, 'NOT_FOUND');
  }

  await recordAuditLog({
    actor: user,
    action: 'PROFILE_UPDATED',
    targetUserId: user._id,
    targetLabel: `${user.name} (${user.email})`,
    requestId: meta.requestId || '',
    ip: meta.ip || '',
    metadata: { updatedFields: Object.keys(allowedFields) },
  });

  return user.toJSON();
}

export async function changePassword(userId, { currentPassword, newPassword }, meta = {}) {
  if (currentPassword === newPassword) {
    throw new AppError(
      'New password must be different from your current password.',
      400,
      'VALIDATION_ERROR'
    );
  }

  const user = await User.findById(userId).select('+passwordHash');
  if (!user) {
    throw new AppError('User not found.', 404, 'NOT_FOUND');
  }

  const isMatch = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!isMatch) {
    throw new AppError(
      'Current password is incorrect.',
      400,
      'INVALID_CURRENT_PASSWORD'
    );
  }

  user.passwordHash = await bcrypt.hash(newPassword, env.BCRYPT_SALT_ROUNDS);
  user.tokenVersion = (user.tokenVersion || 0) + 1;
  await user.save();

  await UserSession.updateMany(
    { userId: user._id, revokedAt: null },
    { $set: { revokedAt: new Date() } }
  );

  const sessionId = crypto.randomUUID();
  await UserSession.create({
    sessionId,
    userId: user._id,
    userAgent: (meta.userAgent || '').slice(0, 200),
    ip: (meta.ip || '').slice(0, 64),
    lastActiveAt: new Date(),
    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
  });

  await notifyRecipients([user._id], {
    type: 'PASSWORD_CHANGED',
    title: 'Password changed',
    message: 'Your account password was changed and previous sessions were revoked.',
    relatedEntityType: 'User',
    relatedEntityId: user._id,
    dedupeKey: `pwd-changed:${user._id}:${user.tokenVersion}`,
  });

  await recordAuditLog({
    actor: user,
    action: 'PASSWORD_CHANGED',
    targetUserId: user._id,
    targetLabel: `${user.name} (${user.email})`,
    requestId: meta.requestId || '',
    ip: meta.ip || '',
  });

  const accessToken = signAccessToken(user, sessionId);
  return { user: user.toJSON(), accessToken };
}
