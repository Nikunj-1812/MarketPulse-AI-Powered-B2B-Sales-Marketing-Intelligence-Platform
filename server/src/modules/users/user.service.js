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
import { User } from './user.model.js';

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

  // Non-admins only receive active sales team members for assignment workflows
  if (actor.role !== ROLES.ADMIN) {
    filter.status = 'Active';
    filter.role = { $in: [ROLES.SALES_REP, ROLES.SALES_MANAGER] };
  } else {
    if (query.role) {
      filter.role = String(query.role);
    }
    if (query.status) {
      filter.status = String(query.status);
    }
  }

  if (query.search) {
    const safe = escapeRegex(query.search.trim());
    filter.$or = [
      { name: { $regex: safe, $options: 'i' } },
      { email: { $regex: safe, $options: 'i' } },
      { jobTitle: { $regex: safe, $options: 'i' } },
    ];
  }

  const selectFields =
    actor.role === ROLES.ADMIN
      ? '-passwordHash'
      : '_id name email role status jobTitle department';

  const [items, total] = await Promise.all([
    User.find(filter)
      .select(selectFields)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    User.countDocuments(filter),
  ]);

  return {
    items,
    pagination: buildPaginationMeta(total, page, limit),
  };
}

export async function getUserById(userId) {
  const objId = assertObjectId(userId, 'User ID');
  const user = await User.findById(objId);
  if (!user) {
    throw new AppError('User not found.', 404, 'NOT_FOUND');
  }
  return user.toJSON();
}

export async function createUserByAdmin(payload) {
  const existing = await User.findOne({ email: payload.email.toLowerCase() });
  if (existing) {
    throw new AppError('A user with this email already exists.', 409, 'CONFLICT');
  }

  const passwordHash = await bcrypt.hash(payload.password, env.BCRYPT_SALT_ROUNDS);
  const user = await User.create({
    name: payload.name,
    email: payload.email.toLowerCase(),
    passwordHash,
    role: payload.role,
    status: payload.status || 'Active',
    phone: payload.phone || '',
    jobTitle: payload.jobTitle || '',
    department: payload.department || '',
  });

  return user.toJSON();
}

export async function updateUserByAdmin(actorId, targetUserId, updates) {
  const objId = assertObjectId(targetUserId, 'User ID');
  const user = await User.findById(objId).select('+passwordHash');

  if (!user) {
    throw new AppError('User not found.', 404, 'NOT_FOUND');
  }

  const isSelf = String(actorId) === String(user._id);

  if (isSelf && updates.role && updates.role !== ROLES.ADMIN) {
    throw new AppError(
      'You cannot remove the Admin role from your own active account.',
      400,
      'SELF_ROLE_DEMOTION_BLOCKED'
    );
  }

  if (isSelf && updates.status === 'Inactive') {
    throw new AppError(
      'You cannot deactivate your own active Admin account.',
      400,
      'SELF_DEACTIVATION_BLOCKED'
    );
  }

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

  let revokeTokens = false;

  for (const field of ['name', 'phone', 'jobTitle', 'department']) {
    if (updates[field] !== undefined) {
      user[field] = updates[field];
    }
  }

  if (updates.role && updates.role !== user.role) {
    user.role = updates.role;
    revokeTokens = true;
  }

  if (updates.status && updates.status !== user.status) {
    user.status = updates.status;
    if (updates.status === 'Inactive') {
      revokeTokens = true;
    }
  }

  if (updates.password) {
    user.passwordHash = await bcrypt.hash(updates.password, env.BCRYPT_SALT_ROUNDS);
    revokeTokens = true;
  }

  if (revokeTokens) {
    user.tokenVersion = (user.tokenVersion || 0) + 1;
  }

  await user.save();
  return user.toJSON();
}

export async function deleteUserByAdmin(actorId, targetUserId) {
  const objId = assertObjectId(targetUserId, 'User ID');
  if (String(actorId) === String(objId)) {
    throw new AppError('You cannot delete your own account.', 400, 'SELF_DELETE_BLOCKED');
  }

  const user = await User.findByIdAndDelete(objId);
  if (!user) {
    throw new AppError('User not found.', 404, 'NOT_FOUND');
  }

  return { id: objId.toString(), deleted: true };
}
