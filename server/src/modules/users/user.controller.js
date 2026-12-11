import { asyncHandler } from '../../shared/utils/asyncHandler.js';
import { sendSuccess } from '../../shared/utils/apiResponse.js';
import * as userService from './user.service.js';

function getReqMeta(req) {
  return {
    requestId: req.requestId || '',
    ip: req.ip || '',
  };
}

export const listUsers = asyncHandler(async (req, res) => {
  const result = await userService.listUsers(
    req.user,
    req.validatedQuery || req.query
  );
  return sendSuccess(
    res,
    { items: result.items, summary: result.summary },
    200,
    { pagination: result.pagination }
  );
});

export const listApprovals = asyncHandler(async (req, res) => {
  const statusFilter = req.query.status || 'Pending Approval';
  const result = await userService.listUsers(req.user, {
    ...req.query,
    status: statusFilter,
  });
  return sendSuccess(
    res,
    { items: result.items, summary: result.summary },
    200,
    { pagination: result.pagination }
  );
});

export const getUser = asyncHandler(async (req, res) => {
  const user = await userService.getUserById(req.params.id);
  return sendSuccess(res, { user });
});

export const createUser = asyncHandler(async (req, res) => {
  const user = await userService.createUserByAdmin(req.body, req.user, getReqMeta(req));
  return sendSuccess(res, { user }, 201);
});

export const inviteUser = asyncHandler(async (req, res) => {
  const data = await userService.inviteUserByAdmin(req.body, req.user, getReqMeta(req));
  return sendSuccess(res, data, 201);
});

export const approveUser = asyncHandler(async (req, res) => {
  const data = await userService.approveRegistration(
    req.user,
    req.params.id,
    req.body,
    getReqMeta(req)
  );
  return sendSuccess(res, data);
});

export const rejectUser = asyncHandler(async (req, res) => {
  const data = await userService.rejectRegistration(
    req.user,
    req.params.id,
    req.body,
    getReqMeta(req)
  );
  return sendSuccess(res, data);
});

export const restoreUser = asyncHandler(async (req, res) => {
  const data = await userService.restoreRejectedRegistration(
    req.user,
    req.params.id,
    getReqMeta(req)
  );
  return sendSuccess(res, data);
});

export const updateUser = asyncHandler(async (req, res) => {
  const user = await userService.updateUserByAdmin(
    req.user,
    req.params.id,
    req.body,
    getReqMeta(req)
  );
  return sendSuccess(res, { user });
});

export const changeRole = asyncHandler(async (req, res) => {
  const user = await userService.updateUserByAdmin(
    req.user,
    req.params.id,
    { role: req.body.role },
    getReqMeta(req)
  );
  return sendSuccess(res, { user });
});

export const changeStatus = asyncHandler(async (req, res) => {
  const user = await userService.changeUserStatus(
    req.user,
    req.params.id,
    req.body,
    getReqMeta(req)
  );
  return sendSuccess(res, { user });
});

export const resendInvitation = asyncHandler(async (req, res) => {
  const data = await userService.resendActivationInvitation(
    req.user,
    req.params.id,
    getReqMeta(req)
  );
  return sendSuccess(res, data);
});

export const revokeSessions = asyncHandler(async (req, res) => {
  const data = await userService.revokeUserSessionsByAdmin(
    req.user,
    req.params.id,
    getReqMeta(req)
  );
  return sendSuccess(res, data);
});

export const initiatePasswordReset = asyncHandler(async (req, res) => {
  const data = await userService.initiateAdminPasswordReset(
    req.user,
    req.params.id,
    getReqMeta(req)
  );
  return sendSuccess(res, data);
});

export const getUserActivity = asyncHandler(async (req, res) => {
  const data = await userService.getUserActivityTimeline(req.params.id);
  return sendSuccess(res, data);
});

export const deleteUser = asyncHandler(async (req, res) => {
  const result = await userService.deleteUserByAdmin(
    req.user._id,
    req.params.id,
    getReqMeta(req)
  );
  return sendSuccess(res, result);
});
