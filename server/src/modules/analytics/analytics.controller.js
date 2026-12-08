import { asyncHandler } from '../../shared/utils/asyncHandler.js';
import { sendSuccess } from '../../shared/utils/apiResponse.js';
import * as analyticsService from './analytics.service.js';

export const getDashboard = asyncHandler(async (req, res) => {
  const analytics = await analyticsService.getDashboardAnalytics(
    req.user,
    req.validatedQuery || req.query
  );
  return sendSuccess(res, analytics);
});
