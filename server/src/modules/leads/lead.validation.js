import { z } from 'zod';
import { LEAD_SOURCES, LEAD_STATUSES } from './lead.model.js';

export const createLeadSchema = z.object({
  title: z.string().trim().min(2, 'Lead title is required').max(180),
  companyId: z.string().trim().min(1, 'Company selection is required'),
  contactId: z.string().trim().nullable().optional(),
  assignedTo: z.string().trim().nullable().optional(),
  campaignId: z.string().trim().nullable().optional(),
  source: z.enum(LEAD_SOURCES).optional().default('Outbound Sales'),
  status: z.enum(LEAD_STATUSES).optional().default('New'),
  estimatedValue: z.coerce.number().min(0, 'Estimated value cannot be negative').optional().default(0),
  note: z.string().trim().max(2000).optional(),
  followUpAt: z.string().trim().nullable().optional(),
  lostReason: z.string().trim().max(500).optional().default(''),
});

export const updateLeadSchema = z.object({
  title: z.string().trim().min(2).max(180).optional(),
  contactId: z.string().trim().nullable().optional(),
  assignedTo: z.string().trim().nullable().optional(),
  campaignId: z.string().trim().nullable().optional(),
  source: z.enum(LEAD_SOURCES).optional(),
  status: z.enum(LEAD_STATUSES).optional(),
  estimatedValue: z.coerce.number().min(0).optional(),
  note: z.string().trim().max(2000).optional(),
  followUpAt: z.string().trim().nullable().optional(),
  lostReason: z.string().trim().max(500).optional(),
});

export const addLeadNoteSchema = z.object({
  content: z.string().trim().min(1, 'Note content is required').max(2000),
});

export const bulkUpdateLeadsSchema = z
  .object({
    ids: z
      .array(z.string().trim().min(1))
      .min(1, 'Select at least one lead')
      .max(50, 'Cannot update more than 50 leads at once'),
    status: z.enum(LEAD_STATUSES).optional(),
    assignedTo: z.string().trim().nullable().optional(),
  })
  .refine(
    (d) => d.status !== undefined || d.assignedTo !== undefined,
    'Provide status or assignedTo to update'
  );
