import { z } from 'zod';
import { COMPANY_SIZES, COMPANY_STATUSES } from './company.model.js';

export const createCompanySchema = z.object({
  name: z.string().trim().min(2, 'Company name is required').max(160),
  website: z.string().trim().max(255).optional().default(''),
  industry: z.string().trim().min(2, 'Industry is required').max(100),
  location: z.string().trim().min(2, 'Location is required').max(120),
  employeeCount: z.coerce.number().int().min(1, 'Employee count must be at least 1'),
  annualRevenue: z.coerce.number().min(0, 'Annual revenue cannot be negative'),
  size: z.enum(COMPANY_SIZES),
  status: z.enum(COMPANY_STATUSES).optional().default('Prospect'),
  assignedTo: z.string().trim().nullable().optional(),
});

export const updateCompanySchema = createCompanySchema.partial();

export const bulkArchiveCompaniesSchema = z.object({
  ids: z
    .array(z.string().trim().min(1))
    .min(1, 'Select at least one company')
    .max(50, 'Cannot process more than 50 companies at once'),
});
