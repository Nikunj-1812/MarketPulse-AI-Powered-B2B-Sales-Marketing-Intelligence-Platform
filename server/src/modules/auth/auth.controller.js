import { env } from '../../config/env.js';
import {
  getAuthCookieOptions,
  getClearCookieOptions,
} from '../../config/cookies.js';
import { asyncHandler } from '../../shared/utils/asyncHandler.js';
import { sendSuccess } from '../../shared/utils/apiResponse.js';
import { getUserPermissions } from '../../middleware/rbac.middleware.js';
import * as authService from './auth.service.js';

function getReqMeta(req) {
  return {
    requestId: req.requestId || '',
    ip: req.ip || '',
    userAgent: req.headers['user-agent'] || '',
  };
}

export const register = asyncHandler(async (req, res) => {
  const result = await authService.registerUser(req.body, getReqMeta(req));
  return sendSuccess(res, result, 201);
});

export const login = asyncHandler(async (req, res) => {
  const { user, accessToken } = await authService.loginUser(req.body, getReqMeta(req));
  res.cookie(env.COOKIE_NAME, accessToken, getAuthCookieOptions());
  return sendSuccess(res, {
    user: { ...user, permissions: getUserPermissions(user.role) },
    accessToken,
  });
});

export const logout = asyncHandler(async (req, res) => {
  await authService.logoutSession(req.user?._id, req.sessionId);
  res.clearCookie(env.COOKIE_NAME, getClearCookieOptions());
  return sendSuccess(res, { message: 'Logged out successfully.' });
});

export const activate = asyncHandler(async (req, res) => {
  const result = await authService.activateAccount(req.body, getReqMeta(req));
  return sendSuccess(res, result);
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const result = await authService.requestPasswordReset(req.body, getReqMeta(req));
  return sendSuccess(res, result);
});

export const resetPassword = asyncHandler(async (req, res) => {
  const result = await authService.resetPasswordWithToken(req.body, getReqMeta(req));
  return sendSuccess(res, result);
});

export const getMe = asyncHandler(async (req, res) => {
  const populated = await req.user.populate([
    { path: 'teamId', select: 'name department' },
    { path: 'managerId', select: 'name email role' },
  ]);
  const userObj = populated.toJSON();
  return sendSuccess(res, {
    user: {
      ...userObj,
      permissions: getUserPermissions(userObj.role),
    },
  });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const user = await authService.updateProfile(req.user._id, req.body, getReqMeta(req));
  return sendSuccess(res, { user });
});

export const changePassword = asyncHandler(async (req, res) => {
  const { user, accessToken } = await authService.changePassword(
    req.user._id,
    req.body,
    getReqMeta(req)
  );
  res.cookie(env.COOKIE_NAME, accessToken, getAuthCookieOptions());
  return sendSuccess(res, {
    user,
    accessToken,
    message: 'Password updated successfully.',
  });
});
