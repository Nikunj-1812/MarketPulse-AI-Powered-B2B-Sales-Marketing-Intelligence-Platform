import mongoose from 'mongoose';

export const ACTIVITY_EVENT_TYPES = Object.freeze([
  'HOMEPAGE_VISIT',
  'PRODUCT_PAGE_VISIT',
  'PRICING_PAGE_VISIT',
  'BROCHURE_DOWNLOAD',
  'CONTACT_FORM_SUBMISSION',
  'REPEATED_VISIT',
]);

const activitySchema = new mongoose.Schema(
  {
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: [true, 'Company association is required'],
    },
    visitorId: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    sessionId: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    eventType: {
      type: String,
      enum: ACTIVITY_EVENT_TYPES,
      required: true,
    },
    page: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    pointsAwarded: {
      type: Number,
      min: 0,
      default: 0,
    },
    repeatBonusAwarded: {
      type: Number,
      min: 0,
      default: 0,
    },
    scoringNote: {
      type: String,
      trim: true,
      default: '',
      maxlength: 300,
    },
    idempotencyKey: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      maxlength: 180,
    },
    isSimulated: {
      type: Boolean,
      default: true,
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    occurredAt: {
      type: Date,
      default: Date.now,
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

activitySchema.index({ companyId: 1, occurredAt: -1 });
activitySchema.index({ companyId: 1, eventType: 1, occurredAt: -1 });
activitySchema.index({ companyId: 1, sessionId: 1, occurredAt: 1 });

export const Activity = mongoose.model('Activity', activitySchema);
