import { env } from '../../config/env.js';
import {
  getAuthCookieOptions,
  getClearCookieOptions,
} from '../../config/cookies.js';
import { asyncHandler } from '../../shared/utils/asyncHandler.js';
import { sendSuccess } from '../../shared/utils/apiResponse.js';
import * as authService from './auth.service.js';

export const register = asyncHandler(async (req, res) => {
  const { user, accessToken } = await authService.registerUser(req.body);
  res.cookie(env.COOKIE_NAME, accessToken, getAuthCookieOptions());
  return sendSuccess(res, { user, accessToken }, 201);
});

export const login = asyncHandler(async (req, res) => {
  const { user, accessToken } = await authService.loginUser(req.body);
  res.cookie(env.COOKIE_NAME, accessToken, getAuthCookieOptions());
  return sendSuccess(res, { user, accessToken });
});

export const logout = asyncHandler(async (_req, res) => {
  res.clearCookie(env.COOKIE_NAME, getClearCookieOptions());
  return sendSuccess(res, { message: 'Logged out successfully.' });
});

export const getMe = asyncHandler(async (req, res) => {
  return sendSuccess(res, { user: req.user.toJSON() });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const user = await authService.updateProfile(req.user._id, req.body);
  return sendSuccess(res, { user });
});

export const changePassword = asyncHandler(async (req, res) => {
  const { user, accessToken } = await authService.changePassword(
    req.user._id,
    req.body
  );
  res.cookie(env.COOKIE_NAME, accessToken, getAuthCookieOptions());
  return sendSuccess(res, {
    user,
    accessToken,
    message: 'Password updated successfully.',
  });
});
