import { asyncHandler } from '../../shared/utils/asyncHandler.js';
import { sendSuccess } from '../../shared/utils/apiResponse.js';
import * as notificationService from './notification.service.js';

export const listNotifications = asyncHandler(async (req, res) => {
  const result = await notificationService.listUserNotifications(
    req.user._id,
    req.validatedQuery || req.query
  );
  return sendSuccess(
    res,
    { items: result.items, unreadCount: result.unreadCount },
    200,
    { pagination: result.pagination }
  );
});

export const markOneRead = asyncHandler(async (req, res) => {
  const result = await notificationService.markNotificationRead(
    req.user._id,
    req.params.id
  );
  return sendSuccess(res, result);
});

export const markAllRead = asyncHandler(async (req, res) => {
  const result = await notificationService.markAllNotificationsRead(req.user._id);
  return sendSuccess(res, result);
});
