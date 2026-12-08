import mongoose from 'mongoose';

export const COMPANY_SIZES = Object.freeze(['Small', 'Medium', 'Large']);
export const COMPANY_STATUSES = Object.freeze(['Prospect', 'Customer', 'Inactive']);
export const INTENT_LEVELS = Object.freeze(['Low', 'Medium', 'High']);

const companySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Company name is required'],
      trim: true,
      minlength: 2,
      maxlength: 160,
    },
    website: {
      type: String,
      trim: true,
      default: '',
      maxlength: 255,
    },
    industry: {
      type: String,
      required: [true, 'Industry is required'],
      trim: true,
      default: 'Jewellery Manufacturing',
      maxlength: 100,
    },
    location: {
      type: String,
      required: [true, 'Location is required'],
      trim: true,
      maxlength: 120,
    },
    employeeCount: {
      type: Number,
      required: [true, 'Employee count is required'],
      min: [1, 'Employee count must be at least 1'],
      default: 25,
    },
    annualRevenue: {
      type: Number,
      required: [true, 'Estimated annual revenue is required'],
      min: [0, 'Annual revenue cannot be negative'],
      default: 0,
    },
    size: {
      type: String,
      enum: COMPANY_SIZES,
      required: [true, 'Company size is required'],
      default: 'Medium',
    },
    status: {
      type: String,
      enum: COMPANY_STATUSES,
      required: true,
      default: 'Prospect',
    },
    intentScore: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
    },
    intentLevel: {
      type: String,
      enum: INTENT_LEVELS,
      default: 'Low',
    },
    intentUpdatedAt: {
      type: Date,
      default: null,
    },
    demoVisitorKey: {
      type: String,
      trim: true,
      unique: true,
      sparse: true,
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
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

companySchema.index({ isArchived: 1, intentScore: -1 });
companySchema.index({ isArchived: 1, annualRevenue: -1 });
companySchema.index({ isArchived: 1, industry: 1, status: 1, size: 1 });
companySchema.index({ isArchived: 1, location: 1, status: 1 });
companySchema.index({ assignedTo: 1, isArchived: 1 });
companySchema.index({ name: 1, industry: 1 });

export const Company = mongoose.model('Company', companySchema);
