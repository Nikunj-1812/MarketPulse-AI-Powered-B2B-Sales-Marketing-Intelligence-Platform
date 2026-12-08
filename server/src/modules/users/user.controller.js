import { asyncHandler } from '../../shared/utils/asyncHandler.js';
import { sendSuccess } from '../../shared/utils/apiResponse.js';
import * as userService from './user.service.js';

export const listUsers = asyncHandler(async (req, res) => {
  const result = await userService.listUsers(
    req.user,
    req.validatedQuery || req.query
  );
  return sendSuccess(res, { items: result.items }, 200, {
    pagination: result.pagination,
  });
});

export const getUser = asyncHandler(async (req, res) => {
  const user = await userService.getUserById(req.params.id);
  return sendSuccess(res, { user });
});

export const createUser = asyncHandler(async (req, res) => {
  const user = await userService.createUserByAdmin(req.body);
  return sendSuccess(res, { user }, 201);
});

export const updateUser = asyncHandler(async (req, res) => {
  const user = await userService.updateUserByAdmin(
    req.user._id,
    req.params.id,
    req.body
  );
  return sendSuccess(res, { user });
});

export const deleteUser = asyncHandler(async (req, res) => {
  const result = await userService.deleteUserByAdmin(req.user._id, req.params.id);
  return sendSuccess(res, result);
});
