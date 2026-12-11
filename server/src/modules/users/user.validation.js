import { z } from 'zod';
import { ALL_ROLES } from '../../middleware/rbac.middleware.js';
import { ACCOUNT_STATUSES } from './user.model.js';

const passwordRule = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(72)
  .regex(/[A-Za-z]/, 'Password must include a letter')
  .regex(/[0-9]/, 'Password must include a number');

const objectIdOrEmpty = z
  .string()
  .trim()
  .optional()
  .nullable()
  .transform((v) => (v === '' ? null : v));

export const createUserSchema = z.object({
  name: z.string().trim().min(2, 'Name is required').max(100),
  email: z.string().trim().toLowerCase().email('Valid email is required'),
  password: passwordRule,
  role: z.enum(ALL_ROLES),
  status: z.enum(ACCOUNT_STATUSES).optional().default('Active'),
  phone: z.string().trim().max(30).optional().default(''),
  companyName: z.string().trim().max(140).optional().default(''),
  jobTitle: z.string().trim().max(100).optional().default(''),
  department: z.string().trim().max(100).optional().default(''),
  employeeId: z.string().trim().max(40).optional().default(''),
  teamId: objectIdOrEmpty,
  managerId: objectIdOrEmpty,
});

export const inviteUserSchema = z.object({
  name: z.string().trim().min(2, 'Name is required').max(100),
  email: z.string().trim().toLowerCase().email('Valid email is required'),
  role: z.enum(ALL_ROLES),
  phone: z.string().trim().max(30).optional().default(''),
  companyName: z.string().trim().max(140).optional().default(''),
  jobTitle: z.string().trim().max(100).optional().default(''),
  department: z.string().trim().max(100).optional().default(''),
  employeeId: z.string().trim().max(40).optional().default(''),
  teamId: objectIdOrEmpty,
  managerId: objectIdOrEmpty,
});

export const updateUserSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  email: z.string().trim().toLowerCase().email().optional(),
  password: passwordRule.optional(),
  role: z.enum(ALL_ROLES).optional(),
  status: z.enum(ACCOUNT_STATUSES).optional(),
  phone: z.string().trim().max(30).optional(),
  companyName: z.string().trim().max(140).optional(),
  jobTitle: z.string().trim().max(100).optional(),
  department: z.string().trim().max(100).optional(),
  employeeId: z.string().trim().max(40).optional(),
  teamId: objectIdOrEmpty,
  managerId: objectIdOrEmpty,
  reviewNote: z.string().trim().max(500).optional(),
});

export const approveUserSchema = z.object({
  role: z.enum(ALL_ROLES),
  department: z.string().trim().max(100).optional(),
  teamId: objectIdOrEmpty,
  managerId: objectIdOrEmpty,
  reviewNote: z.string().trim().max(500).optional().default(''),
});

export const rejectUserSchema = z.object({
  reason: z.string().trim().min(3, 'Rejection reason is required').max(400),
  reviewNote: z.string().trim().max(500).optional().default(''),
});

export const changeRoleSchema = z.object({
  role: z.enum(ALL_ROLES),
});

export const changeStatusSchema = z.object({
  status: z.enum(['Active', 'Suspended', 'Deactivated', 'Inactive']),
  reason: z.string().trim().max(300).optional().default(''),
});
