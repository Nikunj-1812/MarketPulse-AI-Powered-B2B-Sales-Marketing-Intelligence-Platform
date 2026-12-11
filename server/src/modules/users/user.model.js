import mongoose from 'mongoose';
import { ALL_ROLES, ROLES } from '../../middleware/rbac.middleware.js';

export const ACCOUNT_STATUSES = Object.freeze([
  'Pending Approval',
  'Approved – Awaiting Activation',
  'Active',
  'Rejected',
  'Suspended',
  'Deactivated',
  'Inactive',
]);

export const PUBLIC_SIGNUP_ROLES = Object.freeze([
  ROLES.SALES_MANAGER,
  ROLES.SALES_REP,
  ROLES.MARKETING_MANAGER,
]);

export function deriveUsernameFromEmail(email = '') {
  const local = String(email).split('@')[0] || 'user';
  return local.toLowerCase().replace(/[^a-z0-9._-]/g, '').slice(0, 40) || 'user';
}

const notificationPrefsSchema = new mongoose.Schema(
  {
    inApp: { type: Boolean, default: true },
    email: { type: Boolean, default: true },
    newLead: { type: Boolean, default: true },
    highIntent: { type: Boolean, default: true },
    taskReminder: { type: Boolean, default: true },
    dueDateReminder: { type: Boolean, default: true },
    campaign: { type: Boolean, default: true },
    teamAssignment: { type: Boolean, default: true },
    securityAlerts: { type: Boolean, default: true },
  },
  { _id: false }
);

const appearancePrefsSchema = new mongoose.Schema(
  {
    theme: { type: String, enum: ['light', 'dark', 'system'], default: 'system' },
    language: { type: String, trim: true, default: 'en-US', maxlength: 20 },
    timezone: { type: String, trim: true, default: 'Asia/Kolkata', maxlength: 60 },
    defaultDashboard: { type: String, trim: true, default: 'executive', maxlength: 40 },
    defaultDateRange: { type: String, enum: ['7d', '30d', '90d'], default: '30d' },
    tableDensity: { type: String, enum: ['comfortable', 'compact'], default: 'comfortable' },
  },
  { _id: false }
);

const loginEventSchema = new mongoose.Schema(
  {
    at: { type: Date, default: Date.now },
    outcome: { type: String, enum: ['Success', 'Failed'], required: true },
    ip: { type: String, default: '', maxlength: 64 },
    userAgent: { type: String, default: '', maxlength: 200 },
    note: { type: String, default: '', maxlength: 160 },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    displayName: {
      type: String,
      trim: true,
      default: '',
      maxlength: 80,
    },
    username: {
      type: String,
      trim: true,
      lowercase: true,
      default: '',
      maxlength: 60,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Please provide a valid email address'],
    },
    passwordHash: {
      type: String,
      required: [true, 'Password hash is required'],
      select: false,
    },
    role: {
      type: String,
      enum: ALL_ROLES,
      default: ROLES.SALES_REP,
      required: true,
    },
    status: {
      type: String,
      enum: ACCOUNT_STATUSES,
      default: 'Active',
      required: true,
    },
    phone: {
      type: String,
      trim: true,
      default: '',
      maxlength: 30,
    },
    companyName: {
      type: String,
      trim: true,
      default: '',
      maxlength: 140,
    },
    jobTitle: {
      type: String,
      trim: true,
      default: '',
      maxlength: 100,
    },
    department: {
      type: String,
      trim: true,
      default: '',
      maxlength: 100,
    },
    employeeId: {
      type: String,
      trim: true,
      default: '',
      maxlength: 40,
    },
    location: {
      type: String,
      trim: true,
      default: '',
      maxlength: 120,
    },
    bio: {
      type: String,
      trim: true,
      default: '',
      maxlength: 500,
    },
    avatar: {
      type: String,
      trim: true,
      default: '',
      maxlength: 400,
    },
    teamId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Team',
      default: null,
    },
    managerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    registrationMessage: {
      type: String,
      trim: true,
      default: '',
      maxlength: 500,
    },
    requestedRole: {
      type: String,
      enum: [...PUBLIC_SIGNUP_ROLES, ''],
      default: '',
    },
    requestedRoleInfo: {
      type: String,
      trim: true,
      default: '',
      maxlength: 100,
    },
    termsAcceptedAt: {
      type: Date,
      default: null,
    },
    emailVerified: {
      type: Boolean,
      default: false,
    },
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    approvedAt: {
      type: Date,
      default: null,
    },
    activatedAt: {
      type: Date,
      default: null,
    },
    rejectedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    rejectedAt: {
      type: Date,
      default: null,
    },
    rejectionReason: {
      type: String,
      trim: true,
      default: '',
      maxlength: 400,
    },
    reviewNote: {
      type: String,
      trim: true,
      default: '',
      maxlength: 500,
    },
    suspendedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    suspendedAt: {
      type: Date,
      default: null,
    },
    suspensionReason: {
      type: String,
      trim: true,
      default: '',
      maxlength: 300,
    },
    activationTokenHash: {
      type: String,
      default: null,
      select: false,
    },
    activationTokenExpiresAt: {
      type: Date,
      default: null,
      select: false,
    },
    resetTokenHash: {
      type: String,
      default: null,
      select: false,
    },
    resetTokenExpiresAt: {
      type: Date,
      default: null,
      select: false,
    },
    tokenVersion: {
      type: Number,
      default: 0,
    },
    lastLoginAt: {
      type: Date,
      default: null,
    },
    notificationPreferences: {
      type: notificationPrefsSchema,
      default: () => ({}),
    },
    appearancePreferences: {
      type: appearancePrefsSchema,
      default: () => ({}),
    },
    loginHistory: {
      type: [loginEventSchema],
      default: [],
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        if (!ret.username && ret.email) {
          ret.username = deriveUsernameFromEmail(ret.email);
        }
        delete ret.passwordHash;
        delete ret.activationTokenHash;
        delete ret.activationTokenExpiresAt;
        delete ret.resetTokenHash;
        delete ret.resetTokenExpiresAt;
        delete ret.__v;
        return ret;
      },
    },
  }
);

userSchema.index({ role: 1, status: 1 });
userSchema.index({ status: 1, createdAt: -1 });
userSchema.index({ teamId: 1 });
userSchema.index({ managerId: 1 });
userSchema.index({ department: 1 });

export const User = mongoose.model('User', userSchema);
