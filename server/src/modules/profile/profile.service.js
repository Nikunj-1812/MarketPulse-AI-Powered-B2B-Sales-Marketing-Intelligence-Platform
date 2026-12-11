import { z } from 'zod';
import { AppError } from '../../shared/errors/AppError.js';
import { getUserPermissions } from '../../middleware/rbac.middleware.js';
import { recordAuditLog } from '../audit/audit.service.js';
import { UserSession } from '../auth/session.model.js';
import { Company } from '../companies/company.model.js';
import { Lead } from '../leads/lead.model.js';
import { Task } from '../tasks/task.model.js';
import { User } from '../users/user.model.js';

export const updateProfileDetailsSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  displayName: z.string().trim().max(80).optional(),
  phone: z.string().trim().max(30).optional(),
  location: z.string().trim().max(120).optional(),
  bio: z.string().trim().max(500).optional(),
  jobTitle: z.string().trim().max(100).optional(),
  department: z.string().trim().max(100).optional(),
  timezone: z.string().trim().max(60).optional(),
  preferredLanguage: z.string().trim().max(20).optional(),
});

export const preferencesSchema = z.object({
  notificationPreferences: z
    .object({
      inApp: z.boolean().optional(),
      email: z.boolean().optional(),
      newLead: z.boolean().optional(),
      highIntent: z.boolean().optional(),
      taskReminder: z.boolean().optional(),
      dueDateReminder: z.boolean().optional(),
      campaign: z.boolean().optional(),
      teamAssignment: z.boolean().optional(),
      securityAlerts: z.boolean().optional(),
    })
    .optional(),
  appearancePreferences: z
    .object({
      theme: z.enum(['light', 'dark', 'system']).optional(),
      language: z.string().trim().max(20).optional(),
      timezone: z.string().trim().max(60).optional(),
      defaultDashboard: z.string().trim().max(40).optional(),
      defaultDateRange: z.enum(['7d', '30d', '90d']).optional(),
      tableDensity: z.enum(['comfortable', 'compact']).optional(),
    })
    .optional(),
});

export async function getFullProfile(userId) {
  const user = await User.findById(userId)
    .populate('teamId', 'name department')
    .populate('managerId', 'name email role')
    .populate('approvedBy', 'name email');
  if (!user) throw new AppError('User not found.', 404, 'NOT_FOUND');

  const obj = user.toJSON();
  return {
    ...obj,
    permissions: getUserPermissions(obj.role),
  };
}

export async function updatePersonalProfile(userId, body, meta = {}) {
  const user = await User.findById(userId);
  if (!user) throw new AppError('User not found.', 404, 'NOT_FOUND');

  for (const field of ['name', 'displayName', 'phone', 'location', 'bio', 'jobTitle', 'department']) {
    if (body[field] !== undefined) {
      user[field] = body[field];
    }
  }
  if (body.timezone !== undefined) {
    user.appearancePreferences = {
      ...(user.appearancePreferences?.toObject?.() || user.appearancePreferences || {}),
      timezone: body.timezone,
    };
  }
  if (body.preferredLanguage !== undefined) {
    user.appearancePreferences = {
      ...(user.appearancePreferences?.toObject?.() || user.appearancePreferences || {}),
      language: body.preferredLanguage,
    };
  }

  await user.save();

  await recordAuditLog({
    actor: user,
    action: 'PROFILE_UPDATED',
    targetUserId: user._id,
    targetLabel: `${user.name} (${user.email})`,
    requestId: meta.requestId || '',
    ip: meta.ip || '',
    metadata: { updatedFields: Object.keys(body) },
  });

  return getFullProfile(userId);
}

export async function updateAvatarPath(userId, avatarUrl, meta = {}) {
  const user = await User.findByIdAndUpdate(
    userId,
    { $set: { avatar: avatarUrl } },
    { returnDocument: 'after' }
  );
  if (!user) throw new AppError('User not found.', 404, 'NOT_FOUND');

  await recordAuditLog({
    actor: user,
    action: 'AVATAR_UPDATED',
    targetUserId: user._id,
    targetLabel: `${user.name} (${user.email})`,
    requestId: meta.requestId || '',
    ip: meta.ip || '',
  });

  return getFullProfile(userId);
}

export async function updateUserPreferences(userId, body, meta = {}) {
  const user = await User.findById(userId);
  if (!user) throw new AppError('User not found.', 404, 'NOT_FOUND');

  if (body.notificationPreferences) {
    const current = user.notificationPreferences?.toObject?.() || user.notificationPreferences || {};
    user.notificationPreferences = {
      ...current,
      ...body.notificationPreferences,
      // Security-critical alerts remain enforced enabled
      securityAlerts: true,
    };
  }

  if (body.appearancePreferences) {
    const current = user.appearancePreferences?.toObject?.() || user.appearancePreferences || {};
    user.appearancePreferences = {
      ...current,
      ...body.appearancePreferences,
    };
  }

  await user.save();

  await recordAuditLog({
    actor: user,
    action: 'PREFERENCES_UPDATED',
    targetUserId: user._id,
    targetLabel: `${user.name} (${user.email})`,
    requestId: meta.requestId || '',
    ip: meta.ip || '',
  });

  return {
    notificationPreferences: user.notificationPreferences,
    appearancePreferences: user.appearancePreferences,
  };
}

export async function listUserSessions(userId, currentSessionId) {
  const sessions = await UserSession.find({ userId, revokedAt: null })
    .sort({ lastActiveAt: -1 })
    .limit(20)
    .lean();

  return sessions.map((s) => ({
    ...s,
    isCurrent: Boolean(currentSessionId && s.sessionId === currentSessionId),
  }));
}

export async function revokeSingleSession(userId, sessionRecordId, meta = {}) {
  const session = await UserSession.findOne({ _id: sessionRecordId, userId });
  if (!session) throw new AppError('Session not found.', 404, 'NOT_FOUND');

  session.revokedAt = new Date();
  await session.save();

  const user = await User.findById(userId).select('name email role').lean();
  await recordAuditLog({
    actor: user,
    action: 'SESSION_REVOKED',
    targetUserId: userId,
    targetLabel: session.sessionId,
    requestId: meta.requestId || '',
    ip: meta.ip || '',
  });

  return { revoked: true, id: session._id.toString() };
}

export async function revokeAllUserSessions(userId, meta = {}) {
  const user = await User.findById(userId);
  if (!user) throw new AppError('User not found.', 404, 'NOT_FOUND');

  user.tokenVersion = (user.tokenVersion || 0) + 1;
  await user.save();

  await UserSession.updateMany(
    { userId, revokedAt: null },
    { $set: { revokedAt: new Date() } }
  );

  await recordAuditLog({
    actor: user,
    action: 'ALL_SESSIONS_REVOKED',
    targetUserId: userId,
    targetLabel: `${user.name} (${user.email})`,
    requestId: meta.requestId || '',
    ip: meta.ip || '',
  });

  return { revokedAll: true };
}

export async function getPersonalActivity(userId) {
  const [user, leads, tasks, companies] = await Promise.all([
    User.findById(userId).select('loginHistory lastLoginAt activatedAt createdAt').lean(),
    Lead.find({ $or: [{ createdBy: userId }, { assignedTo: userId }] })
      .select('title status updatedAt createdAt')
      .sort({ updatedAt: -1 })
      .limit(10)
      .lean(),
    Task.find({ $or: [{ createdBy: userId }, { assignedTo: userId }] })
      .select('title status dueAt updatedAt')
      .sort({ updatedAt: -1 })
      .limit(10)
      .lean(),
    Company.find({ assignedTo: userId, isArchived: false })
      .select('name intentScore intentLevel updatedAt')
      .sort({ updatedAt: -1 })
      .limit(10)
      .lean(),
  ]);

  return {
    loginHistory: user?.loginHistory || [],
    leads,
    tasks,
    companies,
  };
}
