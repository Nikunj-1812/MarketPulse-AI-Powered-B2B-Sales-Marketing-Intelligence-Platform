import mongoose from 'mongoose';

export const NOTIFICATION_TYPES = Object.freeze([
  'HIGH_INTENT_COMPANY',
  'LEAD_ASSIGNED',
  'TASK_DUE_SOON',
  'LEAD_STATUS_CHANGED',
  'CAMPAIGN_TARGET_REACHED',
  'REGISTRATION_SUBMITTED',
  'REGISTRATION_APPROVED',
  'REGISTRATION_REJECTED',
  'ACCOUNT_ACTIVATED',
  'INVITATION_SENT',
  'ROLE_CHANGED',
  'TEAM_ASSIGNED',
  'ACCOUNT_SUSPENDED',
  'ACCOUNT_REACTIVATED',
  'PASSWORD_CHANGED',
  'PASSWORD_RESET_REQUESTED',
  'SESSION_REVOKED',
  'DEMO_ACCESS_REQUEST',
]);

const notificationSchema = new mongoose.Schema(
  {
    recipientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    type: {
      type: String,
      enum: NOTIFICATION_TYPES,
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160,
    },
    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 600,
    },
    relatedEntityType: {
      type: String,
      enum: ['Company', 'Lead', 'Task', 'Campaign', 'User', 'Team', 'DemoAccessRequest', null],
      default: null,
    },
    relatedEntityId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },
    isRead: {
      type: Boolean,
      default: false,
    },
    readAt: {
      type: Date,
      default: null,
    },
    dedupeKey: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

notificationSchema.index({ recipientId: 1, createdAt: -1 });
notificationSchema.index({ recipientId: 1, isRead: 1 });
notificationSchema.index({ recipientId: 1, dedupeKey: 1 }, { unique: true });

export const Notification = mongoose.model('Notification', notificationSchema);
