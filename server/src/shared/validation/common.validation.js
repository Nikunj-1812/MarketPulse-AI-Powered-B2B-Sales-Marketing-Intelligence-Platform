import { z } from 'zod';

export const idParamSchema = z.object({
  id: z
    .string()
    .trim()
    .regex(/^[a-fA-F0-9]{24}$/, 'Invalid resource ObjectId format'),
});

export const baseListQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).max(10000).optional(),
    limit: z.coerce.number().int().min(1).max(100).optional(),
    search: z.string().max(120).optional(),
    sortBy: z.string().max(40).optional(),
    sortOrder: z.enum(['asc', 'desc']).optional(),
  })
  .passthrough();
