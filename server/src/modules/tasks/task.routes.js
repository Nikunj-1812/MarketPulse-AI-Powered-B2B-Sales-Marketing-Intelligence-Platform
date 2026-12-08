import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.middleware.js';
import { validate } from '../../middleware/validate.js';
import * as taskController from './task.controller.js';
import {
  bulkCompleteTasksSchema,
  createTaskSchema,
  updateTaskSchema,
} from './task.validation.js';

const router = Router();

router.use(requireAuth);

router.get('/', taskController.listTasks);
router.post(
  '/bulk-complete',
  validate({ body: bulkCompleteTasksSchema }),
  taskController.bulkComplete
);
router.post('/', validate({ body: createTaskSchema }), taskController.createTask);
router.put('/:id', validate({ body: updateTaskSchema }), taskController.updateTask);
router.patch('/:id', validate({ body: updateTaskSchema }), taskController.updateTask);
router.patch('/:id/complete', taskController.completeTask);
router.delete('/:id', taskController.deleteTask);

export default router;
