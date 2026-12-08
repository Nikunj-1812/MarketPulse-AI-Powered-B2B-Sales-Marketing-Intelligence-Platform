import mongoose from 'mongoose';

export const LEAD_STATUSES = Object.freeze([
  'New',
  'Contacted',
  'Qualified',
  'Proposal',
  'Negotiation',
  'Converted',
  'Lost',
]);

export const LEAD_SOURCES = Object.freeze([
  'Website Enquiry',
  'Outbound Sales',
  'Campaign',
  'Referral',
  'Direct',
]);

const leadNoteSchema = new mongoose.Schema(
  {
    content: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000,
    },
    authorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    authorName: {
      type: String,
      trim: true,
      default: 'System',
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

const leadSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Lead title is required'],
      trim: true,
      minlength: 2,
      maxlength: 180,
    },
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: [true, 'Company reference is required'],
    },
    contactId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Contact',
      default: null,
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
    campaignId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Campaign',
      default: null,
    },
    source: {
      type: String,
      enum: LEAD_SOURCES,
      default: 'Outbound Sales',
    },
    status: {
      type: String,
      enum: LEAD_STATUSES,
      default: 'New',
      required: true,
    },
    estimatedValue: {
      type: Number,
      min: 0,
      default: 0,
    },
    notes: {
      type: [leadNoteSchema],
      default: [],
    },
    followUpAt: {
      type: Date,
      default: null,
    },
    convertedAt: {
      type: Date,
      default: null,
    },
    lostReason: {
      type: String,
      trim: true,
      default: '',
      maxlength: 500,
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

leadSchema.index({ assignedTo: 1, status: 1 });
leadSchema.index({ companyId: 1, status: 1 });
leadSchema.index({ status: 1, createdAt: -1 });
leadSchema.index({ followUpAt: 1 });

export const Lead = mongoose.model('Lead', leadSchema);
