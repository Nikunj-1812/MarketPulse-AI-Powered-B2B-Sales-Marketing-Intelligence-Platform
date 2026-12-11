import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { env } from '../../config/env.js';
import { ROLES } from '../../middleware/rbac.middleware.js';
import { AppError } from '../../shared/errors/AppError.js';
import { assertObjectId } from '../../shared/utils/objectId.js';
import {
  buildPaginationMeta,
  escapeRegex,
  parsePagination,
} from '../../shared/utils/pagination.js';
import { sendTransactionalEmail } from '../../shared/email/email.service.js';
import { recordAuditLog } from '../audit/audit.service.js';
import { generateOneTimeToken } from '../auth/auth.service.js';
import { UserSession } from '../auth/session.model.js';
import { Company } from '../companies/company.model.js';
import { Lead } from '../leads/lead.model.js';
import { notifyRecipients } from '../notifications/notification.service.js';
import { Task } from '../tasks/task.model.js';
import { Team } from '../teams/team.model.js';
import { User } from './user.model.js';

async function assertNoCircularManager(userId, candidateManagerId) {
  if (!candidateManagerId) return null;
  const managerObjId = assertObjectId(candidateManagerId, 'Manager ID');
  if (String(userId) === String(managerObjId)) {
    throw new AppError(
      'A user cannot be assigned as their own reporting manager.',
      400,
      'SELF_MANAGER_BLOCKED'
    );
  }

  const manager = await User.findById(managerObjId).select('_id managerId role status').lean();
  if (!manager) {
    throw new AppError('Reporting manager user not found.', 404, 'MANAGER_NOT_FOUND');
  }

  let cursor = manager.managerId;
  const visited = new Set([String(managerObjId)]);
  while (cursor) {
    if (String(cursor) === String(userId)) {
      throw new AppError(
        'Circular reporting hierarchy detected. Choose a different manager.',
        400,
        'CIRCULAR_MANAGER_HIERARCHY'
      );
    }
    if (visited.has(String(cursor))) break;
    visited.add(String(cursor));
    const parent = await User.findById(cursor).select('managerId').lean();
    cursor = parent?.managerId || null;
  }

  return managerObjId;
}

async function assertValidTeam(teamId) {
  if (!teamId) return null;
  const teamObjId = assertObjectId(teamId, 'Team ID');
  const team = await Team.findById(teamObjId).select('_id').lean();
  if (!team) {
    throw new AppError('Assigned team not found.', 404, 'TEAM_NOT_FOUND');
  }
  return teamObjId;
}

async function ensureNotLastActiveAdmin(targetUser, nextRole, nextStatus) {
  const isCurrentlyActiveAdmin =
    targetUser.role === ROLES.ADMIN && targetUser.status === 'Active';
  if (!isCurrentlyActiveAdmin) return;

  const losesAdmin =
    (nextRole && nextRole !== ROLES.ADMIN) || (nextStatus && nextStatus !== 'Active');
  if (!losesAdmin) return;

  const otherActiveAdmins = await User.countDocuments({
    _id: { $ne: targetUser._id },
    role: ROLES.ADMIN,
    status: 'Active',
  });

  if (otherActiveAdmins === 0) {
    throw new AppError(
      'Cannot demote, suspend, or deactivate the last active Admin account.',
      400,
      'LAST_ACTIVE_ADMIN_PROTECTED'
    );
  }
}

export async function getUserSummaryMetrics() {
  const [totalUsers, pendingApprovals, activeUsers, suspendedUsers, rejectedUsers] =
    await Promise.all([
      User.countDocuments({}),
      User.countDocuments({ status: 'Pending Approval' }),
      User.countDocuments({ status: 'Active' }),
      User.countDocuments({ status: 'Suspended' }),
      User.countDocuments({ status: 'Rejected' }),
    ]);

  return {
    totalUsers,
    pendingApprovals,
    activeUsers,
    suspendedUsers,
    rejectedUsers,
  };
}

export async function listUsers(actor, query = {}) {
  if (actor.role === ROLES.MARKETING_MANAGER) {
    throw new AppError(
      'Marketing Managers are not authorized to list user accounts.',
      403,
      'FORBIDDEN'
    );
  }

  const { page, limit, skip } = parsePagination(query, 20, 100);
  const filter = {};

  if (actor.role !== ROLES.ADMIN) {
    filter.status = 'Active';
    filter.role = { $in: [ROLES.SALES_REP, ROLES.SALES_MANAGER] };
    if (actor.teamId) {
      filter.$or = [{ teamId: actor.teamId }, { managerId: actor._id }, { _id: actor._id }];
    }
  } else {
    if (query.role) filter.role = String(query.role);
    if (query.status) filter.status = String(query.status);
    if (query.department) filter.department = String(query.department);
    if (query.teamId) filter.teamId = assertObjectId(query.teamId, 'Team ID');
  }

  if (query.search) {
    const safe = escapeRegex(query.search.trim());
    const searchClause = [
      { name: { $regex: safe, $options: 'i' } },
      { email: { $regex: safe, $options: 'i' } },
      { jobTitle: { $regex: safe, $options: 'i' } },
      { companyName: { $regex: safe, $options: 'i' } },
    ];
    if (filter.$or) {
      filter.$and = [{ $or: filter.$or }, { $or: searchClause }];
      delete filter.$or;
    } else {
      filter.$or = searchClause;
    }
  }

  const sortOrder =
    query.sortBy === 'name'
      ? { name: query.sortOrder === 'desc' ? -1 : 1 }
      : { createdAt: query.sortOrder === 'asc' ? 1 : -1 };

  const selectFields =
    actor.role === ROLES.ADMIN
      ? '-passwordHash -activationTokenHash -resetTokenHash'
      : '_id name email role status jobTitle department teamId managerId';

  const [items, total, summary] = await Promise.all([
    User.find(filter)
      .select(selectFields)
      .populate('teamId', 'name department')
      .populate('managerId', 'name email role')
      .sort(sortOrder)
      .skip(skip)
      .limit(limit)
      .lean(),
    User.countDocuments(filter),
    actor.role === ROLES.ADMIN ? getUserSummaryMetrics() : Promise.resolve(null),
  ]);

  return {
    items,
    summary,
    pagination: buildPaginationMeta(total, page, limit),
  };
}

export async function getUserById(userId) {
  const objId = assertObjectId(userId, 'User ID');
  const user = await User.findById(objId)
    .populate('teamId', 'name department')
    .populate('managerId', 'name email role')
    .populate('approvedBy', 'name email')
    .populate('rejectedBy', 'name email');
  if (!user) {
    throw new AppError('User not found.', 404, 'NOT_FOUND');
  }
  return user.toJSON();
}

export async function createUserByAdmin(payload, actor, meta = {}) {
  const normalizedEmail = payload.email.toLowerCase().trim();
  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    throw new AppError('A user with this email already exists.', 409, 'CONFLICT');
  }

  const teamId = await assertValidTeam(payload.teamId);
  const managerId = payload.managerId
    ? await assertNoCircularManager(new User()._id, payload.managerId)
    : null;

  const passwordHash = await bcrypt.hash(payload.password, env.BCRYPT_SALT_ROUNDS);
  const user = await User.create({
    name: payload.name,
    displayName: payload.name,
    email: normalizedEmail,
    passwordHash,
    role: payload.role,
    status: payload.status || 'Active',
    phone: payload.phone || '',
    companyName: payload.companyName || '',
    jobTitle: payload.jobTitle || '',
    department: payload.department || '',
    employeeId: payload.employeeId || '',
    teamId,
    managerId,
    emailVerified: payload.status === 'Active',
    activatedAt: payload.status === 'Active' ? new Date() : null,
    approvedBy: actor?._id || null,
    approvedAt: new Date(),
  });

  if (teamId) {
    await Team.updateOne({ _id: teamId }, { $addToSet: { members: user._id } });
  }

  await recordAuditLog({
    actor,
    action: 'USER_CREATED',
    targetUserId: user._id,
    targetLabel: `${user.name} (${user.email})`,
    requestId: meta.requestId || '',
    ip: meta.ip || '',
    metadata: { role: user.role, status: user.status, department: user.department },
  });

  return user.toJSON();
}

export async function inviteUserByAdmin(payload, actor, meta = {}) {
  const normalizedEmail = payload.email.toLowerCase().trim();
  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    throw new AppError('A user with this email already exists.', 409, 'CONFLICT');
  }

  const teamId = await assertValidTeam(payload.teamId);
  const tempSecret = crypto.randomBytes(24).toString('hex');
  const passwordHash = await bcrypt.hash(tempSecret, env.BCRYPT_SALT_ROUNDS);
  const { rawToken, tokenHash, expiresAt } = generateOneTimeToken(72 * 60 * 60 * 1000);

  const newUser = new User({
    name: payload.name,
    displayName: payload.name,
    email: normalizedEmail,
    passwordHash,
    role: payload.role,
    status: 'Approved – Awaiting Activation',
    phone: payload.phone || '',
    companyName: payload.companyName || '',
    jobTitle: payload.jobTitle || '',
    department: payload.department || '',
    employeeId: payload.employeeId || '',
    teamId,
    approvedBy: actor._id,
    approvedAt: new Date(),
    activationTokenHash: tokenHash,
    activationTokenExpiresAt: expiresAt,
  });

  if (payload.managerId) {
    newUser.managerId = await assertNoCircularManager(newUser._id, payload.managerId);
  }

  await newUser.save();

  if (teamId) {
    await Team.updateOne({ _id: teamId }, { $addToSet: { members: newUser._id } });
  }

  const emailStatus = await sendTransactionalEmail({
    to: newUser.email,
    subject: 'You are invited to MarketPulse',
    template: 'user-invitation',
  });

  await notifyRecipients([newUser._id], {
    type: 'INVITATION_SENT',
    title: 'Account invitation created',
    message: `An invitation was issued with role ${newUser.role}. Complete activation to sign in.`,
    relatedEntityType: 'User',
    relatedEntityId: newUser._id,
    dedupeKey: `invite:${newUser._id}:${Date.now()}`,
  });

  await recordAuditLog({
    actor,
    action: 'INVITATION_SENT',
    targetUserId: newUser._id,
    targetLabel: `${newUser.name} (${newUser.email})`,
    requestId: meta.requestId || '',
    ip: meta.ip || '',
    metadata: { role: newUser.role, emailDelivered: emailStatus.delivered },
  });

  return {
    user: newUser.toJSON(),
    emailStatus,
    manualActivationToken: !emailStatus.delivered ? rawToken : undefined,
  };
}

export async function approveRegistration(actor, targetUserId, payload, meta = {}) {
  const objId = assertObjectId(targetUserId, 'User ID');
  const user = await User.findById(objId);
  if (!user) {
    throw new AppError('Registration applicant not found.', 404, 'NOT_FOUND');
  }

  if (user.status !== 'Pending Approval') {
    throw new AppError(
      `Only Pending Approval accounts can be approved (current status: ${user.status}).`,
      400,
      'INVALID_STATUS_TRANSITION'
    );
  }

  const teamId = await assertValidTeam(payload.teamId);
  const managerId = payload.managerId
    ? await assertNoCircularManager(user._id, payload.managerId)
    : null;

  const { rawToken, tokenHash, expiresAt } = generateOneTimeToken(48 * 60 * 60 * 1000);

  user.role = payload.role;
  if (payload.department !== undefined) user.department = payload.department;
  user.teamId = teamId;
  user.managerId = managerId;
  user.reviewNote = payload.reviewNote || '';
  user.status = 'Approved – Awaiting Activation';
  user.approvedBy = actor._id;
  user.approvedAt = new Date();
  user.rejectedBy = null;
  user.rejectedAt = null;
  user.rejectionReason = '';
  user.activationTokenHash = tokenHash;
  user.activationTokenExpiresAt = expiresAt;

  await user.save();

  if (teamId) {
    await Team.updateOne({ _id: teamId }, { $addToSet: { members: user._id } });
  }

  const emailStatus = await sendTransactionalEmail({
    to: user.email,
    subject: 'Your MarketPulse Account Has Been Approved',
    template: 'registration-approved',
  });

  await notifyRecipients([user._id], {
    type: 'REGISTRATION_APPROVED',
    title: 'Registration approved',
    message: `Your account has been approved with role ${user.role}. Complete activation to sign in.`,
    relatedEntityType: 'User',
    relatedEntityId: user._id,
    dedupeKey: `reg-approved:${user._id}:${user.approvedAt.getTime()}`,
  });

  await recordAuditLog({
    actor,
    action: 'REGISTRATION_APPROVED',
    targetUserId: user._id,
    targetLabel: `${user.name} (${user.email})`,
    requestId: meta.requestId || '',
    ip: meta.ip || '',
    metadata: {
      assignedRole: user.role,
      teamId: teamId ? String(teamId) : null,
      managerId: managerId ? String(managerId) : null,
      emailDelivered: emailStatus.delivered,
    },
  });

  return {
    user: user.toJSON(),
    emailStatus,
    manualActivationToken: !emailStatus.delivered ? rawToken : undefined,
  };
}

export async function rejectRegistration(actor, targetUserId, { reason, reviewNote = '' }, meta = {}) {
  const objId = assertObjectId(targetUserId, 'User ID');
  const user = await User.findById(objId);
  if (!user) {
    throw new AppError('Registration applicant not found.', 404, 'NOT_FOUND');
  }

  if (user.status !== 'Pending Approval') {
    throw new AppError(
      `Only Pending Approval accounts can be rejected (current status: ${user.status}).`,
      400,
      'INVALID_STATUS_TRANSITION'
    );
  }

  user.status = 'Rejected';
  user.rejectedBy = actor._id;
  user.rejectedAt = new Date();
  user.rejectionReason = reason;
  user.reviewNote = reviewNote;
  user.activationTokenHash = null;
  user.activationTokenExpiresAt = null;
  user.tokenVersion = (user.tokenVersion || 0) + 1;

  await user.save();

  await notifyRecipients([user._id], {
    type: 'REGISTRATION_REJECTED',
    title: 'Registration application rejected',
    message: `Your application was not approved: ${reason}`,
    relatedEntityType: 'User',
    relatedEntityId: user._id,
    dedupeKey: `reg-rejected:${user._id}:${user.rejectedAt.getTime()}`,
  });

  await recordAuditLog({
    actor,
    action: 'REGISTRATION_REJECTED',
    targetUserId: user._id,
    targetLabel: `${user.name} (${user.email})`,
    requestId: meta.requestId || '',
    ip: meta.ip || '',
    metadata: { reason },
  });

  return { user: user.toJSON() };
}

export async function restoreRejectedRegistration(actor, targetUserId, meta = {}) {
  const objId = assertObjectId(targetUserId, 'User ID');
  const user = await User.findById(objId);
  if (!user) {
    throw new AppError('User application not found.', 404, 'NOT_FOUND');
  }
  if (user.status !== 'Rejected') {
    throw new AppError('Only Rejected applications can be restored to Pending Approval.', 400, 'INVALID_STATUS_TRANSITION');
  }

  user.status = 'Pending Approval';
  user.rejectionReason = '';
  await user.save();

  await recordAuditLog({
    actor,
    action: 'REGISTRATION_RESTORED',
    targetUserId: user._id,
    targetLabel: `${user.name} (${user.email})`,
    requestId: meta.requestId || '',
    ip: meta.ip || '',
  });

  return { user: user.toJSON() };
}

export async function updateUserByAdmin(actor, targetUserId, updates, meta = {}) {
  const objId = assertObjectId(targetUserId, 'User ID');
  const user = await User.findById(objId).select('+passwordHash');

  if (!user) {
    throw new AppError('User not found.', 404, 'NOT_FOUND');
  }

  const isSelf = String(actor._id) === String(user._id);

  if (isSelf && updates.role && updates.role !== ROLES.ADMIN) {
    throw new AppError(
      'You cannot remove the Admin role from your own active account.',
      400,
      'SELF_ROLE_DEMOTION_BLOCKED'
    );
  }

  if (isSelf && updates.status && updates.status !== 'Active') {
    throw new AppError(
      'You cannot suspend or deactivate your own active Admin account.',
      400,
      'SELF_DEACTIVATION_BLOCKED'
    );
  }

  await ensureNotLastActiveAdmin(user, updates.role, updates.status);

  if (updates.email && updates.email.toLowerCase() !== user.email) {
    const duplicate = await User.findOne({
      email: updates.email.toLowerCase(),
      _id: { $ne: user._id },
    });
    if (duplicate) {
      throw new AppError('Another user already uses this email address.', 409, 'CONFLICT');
    }
    user.email = updates.email.toLowerCase();
  }

  if (updates.teamId !== undefined) {
    const prevTeam = user.teamId;
    const nextTeam = await assertValidTeam(updates.teamId);
    if (prevTeam && String(prevTeam) !== String(nextTeam)) {
      await Team.updateOne({ _id: prevTeam }, { $pull: { members: user._id } });
    }
    if (nextTeam) {
      await Team.updateOne({ _id: nextTeam }, { $addToSet: { members: user._id } });
    }
    user.teamId = nextTeam;
  }

  if (updates.managerId !== undefined) {
    user.managerId = updates.managerId
      ? await assertNoCircularManager(user._id, updates.managerId)
      : null;
  }

  let revokeTokens = false;

  for (const field of ['name', 'phone', 'companyName', 'jobTitle', 'department', 'employeeId', 'reviewNote']) {
    if (updates[field] !== undefined) {
      user[field] = updates[field];
    }
  }

  if (updates.role && updates.role !== user.role) {
    const prevRole = user.role;
    user.role = updates.role;
    revokeTokens = true;

    await notifyRecipients([user._id], {
      type: 'ROLE_CHANGED',
      title: 'Account role updated',
      message: `Your role was changed from ${prevRole} to ${updates.role}.`,
      relatedEntityType: 'User',
      relatedEntityId: user._id,
      dedupeKey: `role-changed:${user._id}:${Date.now()}`,
    });

    await recordAuditLog({
      actor,
      action: 'ROLE_CHANGED',
      targetUserId: user._id,
      targetLabel: `${user.name} (${user.email})`,
      requestId: meta.requestId || '',
      ip: meta.ip || '',
      metadata: { from: prevRole, to: updates.role },
    });
  }

  if (updates.status && updates.status !== user.status) {
    const prevStatus = user.status;
    user.status = updates.status;
    if (updates.status !== 'Active') {
      revokeTokens = true;
    }
    await recordAuditLog({
      actor,
      action: updates.status === 'Suspended' ? 'USER_SUSPENDED' : updates.status === 'Active' ? 'USER_REACTIVATED' : 'USER_STATUS_CHANGED',
      targetUserId: user._id,
      targetLabel: `${user.name} (${user.email})`,
      requestId: meta.requestId || '',
      ip: meta.ip || '',
      metadata: { from: prevStatus, to: updates.status },
    });
  }

  if (updates.password) {
    user.passwordHash = await bcrypt.hash(updates.password, env.BCRYPT_SALT_ROUNDS);
    revokeTokens = true;
  }

  if (revokeTokens) {
    user.tokenVersion = (user.tokenVersion || 0) + 1;
    await UserSession.updateMany(
      { userId: user._id, revokedAt: null },
      { $set: { revokedAt: new Date() } }
    );
  }

  await user.save();

  await recordAuditLog({
    actor,
    action: 'USER_UPDATED',
    targetUserId: user._id,
    targetLabel: `${user.name} (${user.email})`,
    requestId: meta.requestId || '',
    ip: meta.ip || '',
    metadata: { fields: Object.keys(updates).filter((k) => k !== 'password') },
  });

  return user.toJSON();
}

export async function changeUserStatus(actor, targetUserId, { status, reason = '' }, meta = {}) {
  const objId = assertObjectId(targetUserId, 'User ID');
  const user = await User.findById(objId);
  if (!user) {
    throw new AppError('User not found.', 404, 'NOT_FOUND');
  }

  if (String(actor._id) === String(user._id) && status !== 'Active') {
    throw new AppError(
      'You cannot suspend or deactivate your own active account.',
      400,
      'SELF_DEACTIVATION_BLOCKED'
    );
  }

  await ensureNotLastActiveAdmin(user, user.role, status);

  const prevStatus = user.status;
  user.status = status;

  if (status === 'Suspended') {
    user.suspendedBy = actor._id;
    user.suspendedAt = new Date();
    user.suspensionReason = reason;
  } else if (status === 'Active') {
    user.suspendedBy = null;
    user.suspendedAt = null;
    user.suspensionReason = '';
    if (!user.activatedAt) user.activatedAt = new Date();
  }

  if (status !== 'Active') {
    user.tokenVersion = (user.tokenVersion || 0) + 1;
    await UserSession.updateMany(
      { userId: user._id, revokedAt: null },
      { $set: { revokedAt: new Date() } }
    );
  }

  await user.save();

  const notifType = status === 'Suspended' ? 'ACCOUNT_SUSPENDED' : 'ACCOUNT_REACTIVATED';
  await notifyRecipients([user._id], {
    type: notifType,
    title: `Account ${status.toLowerCase()}`,
    message: `Your account status changed from ${prevStatus} to ${status}${reason ? `: ${reason}` : '.'}`,
    relatedEntityType: 'User',
    relatedEntityId: user._id,
    dedupeKey: `status:${user._id}:${status}:${Date.now()}`,
  });

  await recordAuditLog({
    actor,
    action: status === 'Suspended' ? 'USER_SUSPENDED' : status === 'Active' ? 'USER_REACTIVATED' : 'USER_DEACTIVATED',
    targetUserId: user._id,
    targetLabel: `${user.name} (${user.email})`,
    requestId: meta.requestId || '',
    ip: meta.ip || '',
    metadata: { from: prevStatus, to: status, reason },
  });

  return user.toJSON();
}

export async function resendActivationInvitation(actor, targetUserId, meta = {}) {
  const objId = assertObjectId(targetUserId, 'User ID');
  const user = await User.findById(objId);
  if (!user) throw new AppError('User not found.', 404, 'NOT_FOUND');

  if (user.status !== 'Approved – Awaiting Activation') {
    throw new AppError(
      'Activation links can only be resent for Approved – Awaiting Activation accounts.',
      400,
      'INVALID_STATUS_TRANSITION'
    );
  }

  const { rawToken, tokenHash, expiresAt } = generateOneTimeToken(48 * 60 * 60 * 1000);
  user.activationTokenHash = tokenHash;
  user.activationTokenExpiresAt = expiresAt;
  await user.save();

  const emailStatus = await sendTransactionalEmail({
    to: user.email,
    subject: 'Your MarketPulse Activation Link',
    template: 'invitation-resent',
  });

  await recordAuditLog({
    actor,
    action: 'INVITATION_RESENT',
    targetUserId: user._id,
    targetLabel: `${user.name} (${user.email})`,
    requestId: meta.requestId || '',
    ip: meta.ip || '',
    metadata: { emailDelivered: emailStatus.delivered },
  });

  return {
    user: user.toJSON(),
    emailStatus,
    manualActivationToken: !emailStatus.delivered ? rawToken : undefined,
  };
}

export async function revokeUserSessionsByAdmin(actor, targetUserId, meta = {}) {
  const objId = assertObjectId(targetUserId, 'User ID');
  const user = await User.findById(objId);
  if (!user) throw new AppError('User not found.', 404, 'NOT_FOUND');

  user.tokenVersion = (user.tokenVersion || 0) + 1;
  await user.save();

  await UserSession.updateMany(
    { userId: user._id, revokedAt: null },
    { $set: { revokedAt: new Date() } }
  );

  await notifyRecipients([user._id], {
    type: 'SESSION_REVOKED',
    title: 'Active sessions revoked',
    message: 'An administrator revoked all active sessions for your account.',
    relatedEntityType: 'User',
    relatedEntityId: user._id,
    dedupeKey: `sessions-revoked:${user._id}:${user.tokenVersion}`,
  });

  await recordAuditLog({
    actor,
    action: 'SESSIONS_REVOKED',
    targetUserId: user._id,
    targetLabel: `${user.name} (${user.email})`,
    requestId: meta.requestId || '',
    ip: meta.ip || '',
  });

  return { id: user._id.toString(), revoked: true };
}

export async function initiateAdminPasswordReset(actor, targetUserId, meta = {}) {
  const objId = assertObjectId(targetUserId, 'User ID');
  const user = await User.findById(objId);
  if (!user) throw new AppError('User not found.', 404, 'NOT_FOUND');

  const { rawToken, tokenHash, expiresAt } = generateOneTimeToken(30 * 60 * 1000);
  user.resetTokenHash = tokenHash;
  user.resetTokenExpiresAt = expiresAt;
  user.tokenVersion = (user.tokenVersion || 0) + 1;
  await user.save();

  await UserSession.updateMany(
    { userId: user._id, revokedAt: null },
    { $set: { revokedAt: new Date() } }
  );

  const emailStatus = await sendTransactionalEmail({
    to: user.email,
    subject: 'MarketPulse Administrator Password Reset',
    template: 'admin-password-reset',
  });

  await recordAuditLog({
    actor,
    action: 'PASSWORD_RESET_INITIATED',
    targetUserId: user._id,
    targetLabel: `${user.name} (${user.email})`,
    requestId: meta.requestId || '',
    ip: meta.ip || '',
    metadata: { emailDelivered: emailStatus.delivered },
  });

  return {
    emailStatus,
    manualResetToken: !emailStatus.delivered ? rawToken : undefined,
  };
}

export async function getUserActivityTimeline(targetUserId) {
  const objId = assertObjectId(targetUserId, 'User ID');
  const user = await User.findById(objId).select('name email role status loginHistory lastLoginAt');
  if (!user) throw new AppError('User not found.', 404, 'NOT_FOUND');

  const [recentLeads, recentTasks, recentCompanies] = await Promise.all([
    Lead.find({ $or: [{ assignedTo: objId }, { createdBy: objId }] })
      .select('title status updatedAt')
      .sort({ updatedAt: -1 })
      .limit(8)
      .lean(),
    Task.find({ $or: [{ assignedTo: objId }, { createdBy: objId }] })
      .select('title status dueAt updatedAt')
      .sort({ updatedAt: -1 })
      .limit(8)
      .lean(),
    Company.find({ assignedTo: objId, isArchived: false })
      .select('name intentScore intentLevel updatedAt')
      .sort({ updatedAt: -1 })
      .limit(8)
      .lean(),
  ]);

  return {
    user: user.toJSON(),
    recentLeads,
    recentTasks,
    recentCompanies,
  };
}

export async function deleteUserByAdmin(actorId, targetUserId, meta = {}) {
  const objId = assertObjectId(targetUserId, 'User ID');
  if (String(actorId) === String(objId)) {
    throw new AppError('You cannot delete or deactivate your own account.', 400, 'SELF_DELETE_BLOCKED');
  }

  const user = await User.findById(objId);
  if (!user) {
    throw new AppError('User not found.', 404, 'NOT_FOUND');
  }

  await ensureNotLastActiveAdmin(user, user.role, 'Deactivated');

  const [hasLeads, hasTasks] = await Promise.all([
    Lead.exists({ $or: [{ assignedTo: objId }, { createdBy: objId }] }),
    Task.exists({ $or: [{ assignedTo: objId }, { createdBy: objId }] }),
  ]);

  // Soft-deactivate if user owns CRM records to protect referential integrity
  if (hasLeads || hasTasks) {
    user.status = 'Deactivated';
    user.tokenVersion = (user.tokenVersion || 0) + 1;
    await user.save();
    await UserSession.updateMany(
      { userId: user._id, revokedAt: null },
      { $set: { revokedAt: new Date() } }
    );
    await recordAuditLog({
      actor: { _id: actorId, name: 'Administrator', role: ROLES.ADMIN },
      action: 'USER_DEACTIVATED',
      targetUserId: user._id,
      targetLabel: `${user.name} (${user.email})`,
      requestId: meta.requestId || '',
      ip: meta.ip || '',
      metadata: { reason: 'Preserved referential integrity for linked CRM records' },
    });
    return { id: objId.toString(), deactivated: true, deleted: false };
  }

  if (user.teamId) {
    await Team.updateOne({ _id: user.teamId }, { $pull: { members: user._id } });
  }
  await User.findByIdAndDelete(objId);

  await recordAuditLog({
    actor: { _id: actorId, name: 'Administrator', role: ROLES.ADMIN },
    action: 'USER_DELETED',
    targetUserId: objId,
    targetLabel: `${user.name} (${user.email})`,
    requestId: meta.requestId || '',
    ip: meta.ip || '',
  });

  return { id: objId.toString(), deleted: true };
}
