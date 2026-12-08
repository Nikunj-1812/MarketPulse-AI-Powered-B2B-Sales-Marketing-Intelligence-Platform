import { z } from 'zod';
import { ACTIVITY_EVENT_TYPES } from './activity.model.js';

const scalarValue = z.union([z.string().max(500), z.number(), z.boolean(), z.null()]);

export const recordActivitySchema = z
  .object({
    demoVisitorKey: z.string().trim().min(2).max(100).optional(),
    companyId: z.string().trim().optional(),
    visitorId: z.string().trim().min(2).max(120).optional().default('demo-visitor'),
    sessionId: z.string().trim().min(2).max(120),
    eventType: z.enum(ACTIVITY_EVENT_TYPES),
    page: z
      .string()
      .trim()
      .min(1)
      .max(160)
      .refine((p) => p.startsWith('/'), 'Visited page must be a relative path starting with /'),
    idempotencyKey: z.string().trim().min(4).max(180).optional(),
    eventId: z.string().trim().min(4).max(180).optional(),
    occurredAt: z.string().datetime().optional(),
    metadata: z.record(z.string().max(64), scalarValue).optional().default({}),
  })
  .refine(
    (data) => Boolean(data.demoVisitorKey || data.companyId),
    'Either demoVisitorKey or an authorized companyId is required'
  );
