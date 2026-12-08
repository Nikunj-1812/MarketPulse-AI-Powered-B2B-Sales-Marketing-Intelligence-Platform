import mongoose from 'mongoose';
import { COMPANY_SIZES } from '../companies/company.model.js';

export const CAMPAIGN_STATUSES = Object.freeze(['Draft', 'Active', 'Completed']);

const campaignSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Campaign name is required'],
      trim: true,
      minlength: 2,
      maxlength: 160,
    },
    description: {
      type: String,
      required: [true, 'Campaign objective/description is required'],
      trim: true,
      maxlength: 2000,
    },
    targetIndustry: {
      type: String,
      trim: true,
      default: '',
      maxlength: 100,
    },
    targetLocation: {
      type: String,
      trim: true,
      default: '',
      maxlength: 120,
    },
    minimumIntentScore: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
    },
    targetSizes: {
      type: [String],
      enum: COMPANY_SIZES,
      default: [],
    },
    targetConversions: {
      type: Number,
      min: 1,
      default: 3,
    },
    startDate: {
      type: Date,
      required: [true, 'Start date is required'],
    },
    endDate: {
      type: Date,
      required: [true, 'End date is required'],
    },
    status: {
      type: String,
      enum: CAMPAIGN_STATUSES,
      default: 'Draft',
      required: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    isArchived: {
      type: Boolean,
      default: false,
    },
    archivedAt: {
      type: Date,
      default: null,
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

campaignSchema.index({ isArchived: 1, status: 1, startDate: -1, endDate: -1 });
campaignSchema.index({ createdBy: 1 });

export const Campaign = mongoose.model('Campaign', campaignSchema);
