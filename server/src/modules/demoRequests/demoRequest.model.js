import mongoose from 'mongoose';

export const DEMO_REQUEST_STATUSES = Object.freeze([
  'New',
  'Reviewed',
  'Scheduled',
  'Completed',
  'Archived',
]);

const demoAccessRequestSchema = new mongoose.Schema(
  {
    requesterName: {
      type: String,
      required: [true, 'Requester name is required'],
      trim: true,
      minlength: 2,
      maxlength: 120,
    },
    email: {
      type: String,
      required: [true, 'Email address is required'],
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Valid email address is required'],
    },
    companyName: {
      type: String,
      required: [true, 'Company name is required'],
      trim: true,
      minlength: 2,
      maxlength: 150,
    },
    phone: {
      type: String,
      trim: true,
      default: '',
      maxlength: 30,
    },
    message: {
      type: String,
      trim: true,
      default: '',
      maxlength: 1000,
    },
    status: {
      type: String,
      enum: DEMO_REQUEST_STATUSES,
      default: 'New',
      required: true,
    },
    assignedAdminId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    assignedAdminName: {
      type: String,
      trim: true,
      default: '',
      maxlength: 120,
    },
    assignedAdminUsername: {
      type: String,
      trim: true,
      default: '',
      maxlength: 60,
    },
    routingFallback: {
      type: Boolean,
      default: false,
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

demoAccessRequestSchema.index({ createdAt: -1 });
demoAccessRequestSchema.index({ assignedAdminId: 1, status: 1, createdAt: -1 });
demoAccessRequestSchema.index({ dedupeKey: 1 });

export const DemoAccessRequest = mongoose.model(
  'DemoAccessRequest',
  demoAccessRequestSchema
);
