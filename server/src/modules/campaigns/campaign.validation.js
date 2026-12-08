import { z } from 'zod';
import { COMPANY_SIZES } from '../companies/company.model.js';
import { CAMPAIGN_STATUSES } from './campaign.model.js';

export const audienceCriteriaSchema = z.object({
  targetIndustry: z.string().trim().max(100).optional().default(''),
  targetLocation: z.string().trim().max(120).optional().default(''),
  minimumIntentScore: z.coerce.number().min(0).max(100).optional().default(0),
  targetSizes: z.array(z.enum(COMPANY_SIZES)).optional().default([]),
});

export const createCampaignSchema = audienceCriteriaSchema
  .extend({
    name: z.string().trim().min(2, 'Campaign name is required').max(160),
    description: z.string().trim().min(4, 'Campaign objective is required').max(2000),
    targetConversions: z.coerce.number().int().min(1).max(1000).optional().default(3),
    startDate: z.string().min(1, 'Start date is required'),
    endDate: z.string().min(1, 'End date is required'),
    status: z.enum(CAMPAIGN_STATUSES).optional().default('Draft'),
    companyIds: z.array(z.string().trim()).optional(),
  })
  .refine(
    (data) => new Date(data.endDate).getTime() >= new Date(data.startDate).getTime(),
    {
      message: 'End date must be on or after start date',
      path: ['endDate'],
    }
  );

export const updateCampaignSchema = z.object({
  name: z.string().trim().min(2).max(160).optional(),
  description: z.string().trim().min(4).max(2000).optional(),
  targetIndustry: z.string().trim().max(100).optional(),
  targetLocation: z.string().trim().max(120).optional(),
  minimumIntentScore: z.coerce.number().min(0).max(100).optional(),
  targetSizes: z.array(z.enum(COMPANY_SIZES)).optional(),
  targetConversions: z.coerce.number().int().min(1).max(1000).optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  status: z.enum(CAMPAIGN_STATUSES).optional(),
  resyncAudience: z.boolean().optional(),
});

export const manageCampaignAccountsSchema = z.object({
  companyIds: z.array(z.string().trim().min(1)).min(1, 'Select at least one company'),
});

export const simulateEngagementSchema = z.object({
  companyId: z.string().trim().min(1, 'Company ID is required'),
  action: z
    .enum(['PRICING_PAGE_VISIT', 'BROCHURE_DOWNLOAD', 'CONTACT_FORM_SUBMISSION'])
    .optional()
    .default('PRICING_PAGE_VISIT'),
});

export const bulkCampaignIdsSchema = z.object({
  ids: z
    .array(z.string().trim().min(1))
    .min(1, 'Select at least one campaign')
    .max(50, 'Cannot process more than 50 campaigns at once'),
});
