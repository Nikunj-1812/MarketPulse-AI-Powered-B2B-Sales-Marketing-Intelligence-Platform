import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.middleware.js';
import { ROLES, requireRoles } from '../../middleware/rbac.middleware.js';
import { sensitiveWriteRateLimiter } from '../../middleware/rateLimiter.js';
import { validate } from '../../middleware/validate.js';
import * as userController from './user.controller.js';
import { createUserSchema, updateUserSchema } from './user.validation.js';

const router = Router();

router.use(requireAuth);

router.get('/', userController.listUsers);
router.get('/:id', requireRoles(ROLES.ADMIN), userController.getUser);
router.post(
  '/',
  sensitiveWriteRateLimiter,
  requireRoles(ROLES.ADMIN),
  validate({ body: createUserSchema }),
  userController.createUser
);
router.put(
  '/:id',
  sensitiveWriteRateLimiter,
  requireRoles(ROLES.ADMIN),
  validate({ body: updateUserSchema }),
  userController.updateUser
);
router.patch(
  '/:id',
  sensitiveWriteRateLimiter,
  requireRoles(ROLES.ADMIN),
  validate({ body: updateUserSchema }),
  userController.updateUser
);
router.delete(
  '/:id',
  sensitiveWriteRateLimiter,
  requireRoles(ROLES.ADMIN),
  userController.deleteUser
);

export default router;
