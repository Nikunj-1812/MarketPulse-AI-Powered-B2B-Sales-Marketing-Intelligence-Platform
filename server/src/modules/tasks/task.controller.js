import { asyncHandler } from '../../shared/utils/asyncHandler.js';
import { sendSuccess } from '../../shared/utils/apiResponse.js';
import * as taskService from './task.service.js';

export const listTasks = asyncHandler(async (req, res) => {
  const result = await taskService.listTasks(
    req.user,
    req.validatedQuery || req.query
  );
  return sendSuccess(res, { items: result.items }, 200, {
    pagination: result.pagination,
  });
});

export const createTask = asyncHandler(async (req, res) => {
  const task = await taskService.createTask(req.user, req.body);
  return sendSuccess(res, { task }, 201);
});

export const updateTask = asyncHandler(async (req, res) => {
  const task = await taskService.updateTask(req.user, req.params.id, req.body);
  return sendSuccess(res, { task });
});

export const completeTask = asyncHandler(async (req, res) => {
  const task = await taskService.updateTask(req.user, req.params.id, {
    status: 'Completed',
  });
  return sendSuccess(res, { task });
});

export const deleteTask = asyncHandler(async (req, res) => {
  const result = await taskService.deleteTask(req.user, req.params.id);
  return sendSuccess(res, result);
});

export const bulkComplete = asyncHandler(async (req, res) => {
  const result = await taskService.bulkCompleteTasks(req.user, req.body.ids);
  return sendSuccess(res, result);
});
