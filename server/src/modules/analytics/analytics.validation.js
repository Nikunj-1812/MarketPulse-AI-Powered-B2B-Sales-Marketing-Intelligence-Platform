import { z } from 'zod';
import { AppError } from '../../shared/errors/AppError.js';

export const analyticsQuerySchema = z.object({
  range: z.enum(['all', '7d', '30d', '90d', 'custom']).optional().default('all'),
  startDate: z.string().trim().optional(),
  endDate: z.string().trim().optional(),
});

export function resolveAnalyticsDateWindow(query = {}) {
  const range = query.range || 'all';
  const now = new Date();

  if (range === 'all') {
    return { range: 'all', startDate: null, endDate: null };
  }

  if (range === '7d' || range === '30d' || range === '90d') {
    const days = range === '7d' ? 7 : range === '30d' ? 30 : 90;
    const startDate = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
    return { range, startDate, endDate: now };
  }

  // Custom date range
  if (!query.startDate || !query.endDate) {
    throw new AppError(
      'Both startDate and endDate are required for a custom date range.',
      400,
      'VALIDATION_ERROR'
    );
  }

  const startDate = new Date(query.startDate);
  const endDate = new Date(query.endDate);

  if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
    throw new AppError('Invalid custom date range provided.', 400, 'VALIDATION_ERROR');
  }

  // Normalize endDate to end of UTC day if date-only string was passed
  if (/^\d{4}-\d{2}-\d{2}$/.test(query.endDate)) {
    endDate.setUTCHours(23, 59, 59, 999);
  }

  if (endDate.getTime() < startDate.getTime()) {
    throw new AppError(
      'Custom endDate must be on or after startDate.',
      400,
      'VALIDATION_ERROR'
    );
  }

  return { range: 'custom', startDate, endDate };
}
