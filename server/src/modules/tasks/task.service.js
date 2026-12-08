import { env } from '../../config/env.js';
import { ROLES } from '../../middleware/rbac.middleware.js';
import { AppError } from '../../shared/errors/AppError.js';
import { assertObjectId } from '../../shared/utils/objectId.js';
import {
  buildPaginationMeta,
  escapeRegex,
  parsePagination,
} from '../../shared/utils/pagination.js';
import { Company } from '../companies/company.model.js';
import { assertCanAccessCompany } from '../companies/company.policy.js';
import { Lead } from '../leads/lead.model.js';
import { createNotification } from '../notifications/notification.service.js';
import { User } from '../users/user.model.js';
import { Task } from './task.model.js';

export function formatTaskStatus(taskDoc) {
  const plain = typeof taskDoc.toJSON === 'function' ? taskDoc.toJSON() : { ...taskDoc };
  const isOverdue =
    plain.status !== 'Completed' &&
    plain.dueAt &&
    new Date(plain.dueAt).getTime() < Date.now();

  return {
    ...plain,
    workflowStatus: plain.status,
    status: isOverdue ? 'Overdue' : plain.status,
    isOverdue,
  };
}

export async function checkAndNotifyTaskDueSoon(task) {
  if (!task || task.status === 'Completed' || !task.dueAt || !task.assignedTo) {
    return null;
  }

  const now = Date.now();
  const dueMs = new Date(task.dueAt).getTime();
  const windowMs = env.TASK_DUE_SOON_HOURS * 60 * 60 * 1000;

  if (dueMs >= now - 60 * 60 * 1000 && dueMs <= now + windowMs) {
    const dueDateKey = new Date(task.dueAt).toISOString().slice(0, 13);
    return createNotification({
      recipientId: task.assignedTo._id || task.assignedTo,
      type: 'TASK_DUE_SOON',
      title: `Task Due Soon: ${task.title}`,
      message: `"${task.title}" is due on ${new Date(task.dueAt).toLocaleString('en-IN', {
        dateStyle: 'medium',
        timeStyle: 'short',
      })}.`,
      relatedEntityType: 'Task',
      relatedEntityId: task._id,
      dedupeKey: `task-due-soon:${task._id.toString()}:${dueDateKey}`,
    });
  }

  return null;
}

export async function scanUpcomingTasksForNotifications() {
  const now = new Date();
  const threshold = new Date(now.getTime() + env.TASK_DUE_SOON_HOURS * 60 * 60 * 1000);

  const dueSoonTasks = await Task.find({
    status: { $ne: 'Completed' },
    dueAt: { $gte: now, $lte: threshold },
  }).lean();

  for (const task of dueSoonTasks) {
    await checkAndNotifyTaskDueSoon(task);
  }
  return dueSoonTasks.length;
}

const TASK_SORT_ALLOWLIST = new Set([
  'dueAt',
  'createdAt',
  'priority',
  'status',
  'title',
]);

export async function listTasks(user, query = {}) {
  const { page, limit, skip } = parsePagination(query, 15, 100);
  const filter = {};

  if ([ROLES.ADMIN, ROLES.SALES_MANAGER].includes(user.role)) {
    if (query.assignedTo) {
      filter.assignedTo = assertObjectId(query.assignedTo, 'Assigned User ID');
    }
  } else {
    filter.$or = [{ assignedTo: user._id }, { createdBy: user._id }];
  }

  const now = new Date();
  if (query.status === 'Overdue') {
    filter.status = { $ne: 'Completed' };
    filter.dueAt = { $lt: now };
  } else if (query.status === 'Pending') {
    filter.status = 'Pending';
    filter.dueAt = { $gte: now };
  } else if (query.status === 'In Progress') {
    filter.status = 'In Progress';
    filter.dueAt = { $gte: now };
  } else if (query.status === 'Completed') {
    filter.status = 'Completed';
  }

  if (query.priority) {
    filter.priority = String(query.priority);
  }

  if (query.companyId) {
    filter.companyId = assertObjectId(query.companyId, 'Company ID');
  }

  if (query.leadId) {
    filter.leadId = assertObjectId(query.leadId, 'Lead ID');
  }

  if (query.search) {
    const safe = escapeRegex(query.search.trim());
    const searchCond = [
      { title: { $regex: safe, $options: 'i' } },
      { description: { $regex: safe, $options: 'i' } },
    ];
    if (filter.$or) {
      filter.$and = [{ $or: filter.$or }, { $or: searchCond }];
      delete filter.$or;
    } else {
      filter.$or = searchCond;
    }
  }

  const sortBy = TASK_SORT_ALLOWLIST.has(query.sortBy) ? query.sortBy : 'dueAt';
  const sortOrder = query.sortOrder === 'desc' ? -1 : 1;
  const sortSpec =
    sortBy === 'dueAt'
      ? { status: 1, dueAt: sortOrder }
      : { [sortBy]: sortOrder, dueAt: 1 };

  const [items, total] = await Promise.all([
    Task.find(filter)
      .populate('assignedTo', 'name email role')
      .populate('createdBy', 'name email role')
      .populate('companyId', 'name intentScore intentLevel')
      .populate('leadId', 'title status')
      .sort(sortSpec)
      .skip(skip)
      .limit(limit)
      .lean(),
    Task.countDocuments(filter),
  ]);

  return {
    items: items.map(formatTaskStatus),
    pagination: buildPaginationMeta(total, page, limit),
  };
}

export async function createTask(user, payload) {
  let assigneeId = user._id;

  if (payload.assignedTo && String(payload.assignedTo) !== String(user._id)) {
    if (![ROLES.ADMIN, ROLES.SALES_MANAGER].includes(user.role)) {
      throw new AppError(
        'Only Admins and Sales Managers can assign tasks to other users.',
        403,
        'FORBIDDEN'
      );
    }
    const targetUserId = assertObjectId(payload.assignedTo, 'Assignee ID');
    const targetUser = await User.findById(targetUserId);
    if (!targetUser || targetUser.status !== 'Active') {
      throw new AppError('Task assignee not found or inactive.', 400, 'INVALID_ASSIGNEE');
    }
    assigneeId = targetUser._id;
  }

  let companyId = null;
  if (payload.companyId) {
    const compObjId = assertObjectId(payload.companyId, 'Company ID');
    const company = await Company.findById(compObjId);
    if (!company || company.isArchived) {
      throw new AppError('Associated company not found.', 404, 'COMPANY_NOT_FOUND');
    }
    if (user.role === ROLES.SALES_REP) {
      await assertCanAccessCompany(user, company);
    }
    companyId = company._id;
  }

  let leadId = null;
  if (payload.leadId) {
    const leadObjId = assertObjectId(payload.leadId, 'Lead ID');
    const lead = await Lead.findById(leadObjId);
    if (!lead) {
      throw new AppError('Associated lead not found.', 404, 'LEAD_NOT_FOUND');
    }
    if (user.role === ROLES.SALES_REP && String(lead.assignedTo) !== String(user._id)) {
      throw new AppError('You cannot attach tasks to unassigned leads.', 403, 'FORBIDDEN');
    }
    leadId = lead._id;
    if (!companyId && lead.companyId) {
      companyId = lead.companyId;
    }
  }

  const dueAt = new Date(payload.dueAt);
  if (Number.isNaN(dueAt.getTime())) {
    throw new AppError('Invalid due date provided.', 400, 'VALIDATION_ERROR');
  }

  const status = payload.status || 'Pending';

  const task = await Task.create({
    title: payload.title,
    description: payload.description || '',
    assignedTo: assigneeId,
    createdBy: user._id,
    companyId,
    leadId,
    priority: payload.priority || 'Medium',
    dueAt,
    status,
    completedAt: status === 'Completed' ? new Date() : null,
  });

  await checkAndNotifyTaskDueSoon(task);

  const populated = await Task.findById(task._id)
    .populate('assignedTo', 'name email role')
    .populate('createdBy', 'name email role')
    .populate('companyId', 'name intentScore intentLevel')
    .populate('leadId', 'title status')
    .lean();

  return formatTaskStatus(populated);
}

export async function updateTask(user, taskId, payload) {
  const objId = assertObjectId(taskId, 'Task ID');
  const task = await Task.findById(objId);
  if (!task) {
    throw new AppError('Task not found.', 404, 'NOT_FOUND');
  }

  const isManagerOrAdmin = [ROLES.ADMIN, ROLES.SALES_MANAGER].includes(user.role);
  const isOwnerOrAssignee =
    String(task.assignedTo) === String(user._id) ||
    String(task.createdBy) === String(user._id);

  if (!isManagerOrAdmin && !isOwnerOrAssignee) {
    throw new AppError('You are not authorized to modify this task.', 403, 'FORBIDDEN');
  }

  if (payload.assignedTo && String(payload.assignedTo) !== String(task.assignedTo)) {
    if (!isManagerOrAdmin) {
      throw new AppError('You cannot reassign tasks to another user.', 403, 'FORBIDDEN');
    }
    const nextAssigneeId = assertObjectId(payload.assignedTo, 'Assignee ID');
    const nextUser = await User.findById(nextAssigneeId);
    if (!nextUser || nextUser.status !== 'Active') {
      throw new AppError('Assignee not found or inactive.', 400, 'INVALID_ASSIGNEE');
    }
    task.assignedTo = nextUser._id;
  }

  for (const field of ['title', 'description', 'priority']) {
    if (payload[field] !== undefined) {
      task[field] = payload[field];
    }
  }

  if (payload.companyId !== undefined) {
    task.companyId = payload.companyId
      ? assertObjectId(payload.companyId, 'Company ID')
      : null;
  }

  if (payload.leadId !== undefined) {
    task.leadId = payload.leadId
      ? assertObjectId(payload.leadId, 'Lead ID')
      : null;
  }

  if (payload.dueAt !== undefined) {
    const nextDue = new Date(payload.dueAt);
    if (Number.isNaN(nextDue.getTime())) {
      throw new AppError('Invalid due date.', 400, 'VALIDATION_ERROR');
    }
    task.dueAt = nextDue;
  }

  if (payload.status !== undefined) {
    // 'Overdue' is derived from dueAt < now and workflow status != 'Completed'
    const normalizedStatus =
      payload.status === 'Overdue' ? 'Pending' : payload.status;
    task.status = normalizedStatus;
    task.completedAt = normalizedStatus === 'Completed' ? new Date() : null;
  }

  await task.save();
  await checkAndNotifyTaskDueSoon(task);

  const populated = await Task.findById(task._id)
    .populate('assignedTo', 'name email role')
    .populate('createdBy', 'name email role')
    .populate('companyId', 'name intentScore intentLevel')
    .populate('leadId', 'title status')
    .lean();

  return formatTaskStatus(populated);
}

export async function deleteTask(user, taskId) {
  const objId = assertObjectId(taskId, 'Task ID');
  const task = await Task.findById(objId);
  if (!task) {
    throw new AppError('Task not found.', 404, 'NOT_FOUND');
  }

  const isManagerOrAdmin = [ROLES.ADMIN, ROLES.SALES_MANAGER].includes(user.role);
  if (!isManagerOrAdmin && String(task.createdBy) !== String(user._id)) {
    throw new AppError('You are not authorized to delete this task.', 403, 'FORBIDDEN');
  }

  await task.deleteOne();
  return { id: objId.toString(), deleted: true };
}

export async function bulkCompleteTasks(user, ids = []) {
  const objIds = ids.map((id) => assertObjectId(id, 'Task ID'));
  const tasks = await Task.find({ _id: { $in: objIds } });
  if (tasks.length !== objIds.length) {
    throw new AppError('One or more selected tasks were not found.', 404, 'NOT_FOUND');
  }

  const isManagerOrAdmin = [ROLES.ADMIN, ROLES.SALES_MANAGER].includes(user.role);
  if (!isManagerOrAdmin) {
    const unauthorized = tasks.some(
      (t) =>
        String(t.assignedTo) !== String(user._id) &&
        String(t.createdBy) !== String(user._id)
    );
    if (unauthorized) {
      throw new AppError(
        'You can only complete tasks assigned to or created by you.',
        403,
        'FORBIDDEN'
      );
    }
  }

  const result = await Task.updateMany(
    { _id: { $in: objIds }, status: { $ne: 'Completed' } },
    { $set: { status: 'Completed', completedAt: new Date() } }
  );

  return { completedCount: result.modifiedCount || 0 };
}
