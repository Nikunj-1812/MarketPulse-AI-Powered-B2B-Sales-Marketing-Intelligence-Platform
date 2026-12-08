import { z } from 'zod';
import {
  ALL_TASK_STATUSES,
  STORED_TASK_STATUSES,
  TASK_PRIORITIES,
} from './task.model.js';

export const createTaskSchema = z.object({
  title: z.string().trim().min(2, 'Task title is required').max(180),
  description: z.string().trim().max(1500).optional().default(''),
  assignedTo: z.string().trim().optional(),
  companyId: z.string().trim().nullable().optional(),
  leadId: z.string().trim().nullable().optional(),
  priority: z.enum(TASK_PRIORITIES).optional().default('Medium'),
  dueAt: z.string().min(1, 'Due date is required'),
  status: z.enum(STORED_TASK_STATUSES).optional().default('Pending'),
});

export const updateTaskSchema = z.object({
  title: z.string().trim().min(2).max(180).optional(),
  description: z.string().trim().max(1500).optional(),
  assignedTo: z.string().trim().optional(),
  companyId: z.string().trim().nullable().optional(),
  leadId: z.string().trim().nullable().optional(),
  priority: z.enum(TASK_PRIORITIES).optional(),
  dueAt: z.string().optional(),
  status: z.enum(ALL_TASK_STATUSES).optional(),
});

export const bulkCompleteTasksSchema = z.object({
  ids: z
    .array(z.string().trim().min(1))
    .min(1, 'Select at least one task')
    .max(50, 'Cannot complete more than 50 tasks at once'),
});
