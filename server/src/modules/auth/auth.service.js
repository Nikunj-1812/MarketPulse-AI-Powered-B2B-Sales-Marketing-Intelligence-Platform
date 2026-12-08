import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../../config/env.js';
import { ROLES } from '../../middleware/rbac.middleware.js';
import { AppError } from '../../shared/errors/AppError.js';
import { User } from '../users/user.model.js';

export function signAccessToken(user) {
  return jwt.sign(
    {
      sub: user._id.toString(),
      role: user.role,
      tokenVersion: user.tokenVersion || 0,
    },
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN }
  );
}

export async function registerUser({
  name,
  email,
  password,
  phone = '',
  jobTitle = '',
  department = '',
}) {
  const existing = await User.findOne({ email: email.toLowerCase().trim() });
  if (existing) {
    throw new AppError(
      'Unable to complete registration with the provided email address.',
      409,
      'CONFLICT'
    );
  }

  const passwordHash = await bcrypt.hash(password, env.BCRYPT_SALT_ROUNDS);

  const user = await User.create({
    name,
    email: email.toLowerCase().trim(),
    passwordHash,
    role: ROLES.SALES_REP, // Public registration never escalates privilege
    status: 'Active',
    phone,
    jobTitle,
    department,
    lastLoginAt: new Date(),
  });

  const accessToken = signAccessToken(user);
  return { user: user.toJSON(), accessToken };
}

export async function loginUser({ email, password }) {
  const user = await User.findOne({ email: email.toLowerCase().trim() }).select(
    '+passwordHash'
  );

  if (!user) {
    throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
  }

  const isMatch = await bcrypt.compare(password, user.passwordHash);
  if (!isMatch) {
    throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
  }

  if (user.status !== 'Active') {
    throw new AppError(
      'Your account is currently deactivated. Please contact an administrator.',
      403,
      'ACCOUNT_DISABLED'
    );
  }

  user.lastLoginAt = new Date();
  await user.save();

  const accessToken = signAccessToken(user);
  return { user: user.toJSON(), accessToken };
}

export async function updateProfile(userId, updates) {
  const allowedFields = {};
  for (const key of ['name', 'phone', 'jobTitle', 'department']) {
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

  return user.toJSON();
}

export async function changePassword(userId, { currentPassword, newPassword }) {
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

  const accessToken = signAccessToken(user);
  return { user: user.toJSON(), accessToken };
}
