import { z } from 'zod';
import { PUBLIC_SIGNUP_ROLES } from '../users/user.model.js';

export const passwordRule = z
  .string()
  .min(8, 'Password must be at least 8 characters long')
  .max(72, 'Password cannot exceed 72 characters')
  .regex(/[A-Za-z]/, 'Password must include at least one letter')
  .regex(/[0-9]/, 'Password must include at least one number');

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
  email: z.string().trim().toLowerCase().email('Valid email address is required'),
  password: passwordRule,
  phone: z.string().trim().max(30).optional().default(''),
  companyName: z.string().trim().max(140).optional().default(''),
  jobTitle: z.string().trim().max(100).optional().default(''),
  department: z.string().trim().max(100).optional().default(''),
  registrationMessage: z.string().trim().max(500).optional().default(''),
  requestedRole: z
    .enum(PUBLIC_SIGNUP_ROLES, {
      error: 'Please select a valid role (Sales Manager, Sales Representative, or Marketing Manager). Admin cannot be selected publicly.',
    })
    .optional()
    .default('Sales Representative'),
  requestedRoleInfo: z.string().trim().max(100).optional().default(''),
  termsAccepted: z
    .boolean()
    .refine((val) => val === true, {
      message: 'You must accept the Terms and Privacy Policy to register.',
    })
    .optional()
    .default(true),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Valid email address is required'),
  password: z.string().min(1, 'Password is required').max(128),
});

export const activateAccountSchema = z.object({
  token: z.string().trim().min(16, 'Valid activation token is required').max(256),
  password: passwordRule.optional(),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().toLowerCase().email('Valid email address is required'),
});

export const resetPasswordSchema = z.object({
  token: z.string().trim().min(16, 'Valid reset token is required').max(256),
  newPassword: passwordRule,
});

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100).optional(),
  displayName: z.string().trim().max(80).optional(),
  phone: z.string().trim().max(30).optional(),
  location: z.string().trim().max(120).optional(),
  bio: z.string().trim().max(500).optional(),
  jobTitle: z.string().trim().max(100).optional(),
  department: z.string().trim().max(100).optional(),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: passwordRule,
});
