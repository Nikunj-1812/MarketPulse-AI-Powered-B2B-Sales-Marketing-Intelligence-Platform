import { asyncHandler } from '../../shared/utils/asyncHandler.js';
import { sendSuccess } from '../../shared/utils/apiResponse.js';
import * as activityService from './activity.service.js';

export const listDemoCompanies = asyncHandler(async (_req, res) => {
  const items = await activityService.listPublicDemoCompanies();
  return sendSuccess(res, { items });
});

export const recordActivity = asyncHandler(async (req, res) => {
  const result = await activityService.recordActivity(req.body, req.user || null);
  return sendSuccess(res, result, result.duplicate ? 200 : 201);
});

export const listActivities = asyncHandler(async (req, res) => {
  const result = await activityService.listActivities(
    req.user,
    req.validatedQuery || req.query
  );
  return sendSuccess(res, { items: result.items }, 200, {
    pagination: result.pagination,
  });
});
