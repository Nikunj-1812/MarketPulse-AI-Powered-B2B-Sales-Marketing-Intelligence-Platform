import { z } from 'zod';
import { ALL_ROLES } from '../../middleware/rbac.middleware.js';

const passwordRule = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(72)
  .regex(/[A-Za-z]/, 'Password must include a letter')
  .regex(/[0-9]/, 'Password must include a number');

export const createUserSchema = z.object({
  name: z.string().trim().min(2, 'Name is required').max(100),
  email: z.string().trim().toLowerCase().email('Valid email is required'),
  password: passwordRule,
  role: z.enum(ALL_ROLES),
  status: z.enum(['Active', 'Inactive']).optional().default('Active'),
  phone: z.string().trim().max(30).optional().default(''),
  jobTitle: z.string().trim().max(100).optional().default(''),
  department: z.string().trim().max(100).optional().default(''),
});

export const updateUserSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  email: z.string().trim().toLowerCase().email().optional(),
  password: passwordRule.optional(),
  role: z.enum(ALL_ROLES).optional(),
  status: z.enum(['Active', 'Inactive']).optional(),
  phone: z.string().trim().max(30).optional(),
  jobTitle: z.string().trim().max(100).optional(),
  department: z.string().trim().max(100).optional(),
});
