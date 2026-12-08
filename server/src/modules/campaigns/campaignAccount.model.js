import mongoose from 'mongoose';

const campaignAccountSchema = new mongoose.Schema(
  {
    campaignId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Campaign',
      required: true,
    },
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: true,
    },
    addedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    selectionMode: {
      type: String,
      enum: ['Criteria Match', 'Manual'],
      default: 'Criteria Match',
    },
    intentScoreAtEntry: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
    },
    simulatedTouches: {
      type: Number,
      min: 0,
      default: 0,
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

campaignAccountSchema.index({ campaignId: 1, companyId: 1 }, { unique: true });
campaignAccountSchema.index({ companyId: 1 });

export const CampaignAccount = mongoose.model('CampaignAccount', campaignAccountSchema);
