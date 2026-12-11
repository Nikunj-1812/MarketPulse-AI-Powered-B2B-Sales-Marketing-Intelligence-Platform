import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.middleware.js';
import {
  PERMISSIONS,
  requirePermissions,
  ROLES,
  requireRoles,
} from '../../middleware/rbac.middleware.js';
import { sensitiveWriteRateLimiter } from '../../middleware/rateLimiter.js';
import { validate } from '../../middleware/validate.js';
import * as userController from './user.controller.js';
import {
  approveUserSchema,
  changeRoleSchema,
  changeStatusSchema,
  createUserSchema,
  inviteUserSchema,
  rejectUserSchema,
  updateUserSchema,
} from './user.validation.js';

const router = Router();

router.use(requireAuth);

router.get('/', userController.listUsers);
router.get(
  '/approvals',
  requirePermissions(PERMISSIONS.USERS_APPROVE),
  userController.listApprovals
);
router.get('/:id', requireRoles(ROLES.ADMIN), userController.getUser);
router.get(
  '/:id/activity',
  requirePermissions(PERMISSIONS.USERS_VIEW),
  requireRoles(ROLES.ADMIN),
  userController.getUserActivity
);

router.post(
  '/',
  sensitiveWriteRateLimiter,
  requirePermissions(PERMISSIONS.USERS_CREATE),
  validate({ body: createUserSchema }),
  userController.createUser
);
router.post(
  '/invite',
  sensitiveWriteRateLimiter,
  requirePermissions(PERMISSIONS.USERS_CREATE),
  validate({ body: inviteUserSchema }),
  userController.inviteUser
);
router.post(
  '/:id/approve',
  sensitiveWriteRateLimiter,
  requirePermissions(PERMISSIONS.USERS_APPROVE, PERMISSIONS.USERS_ASSIGN_ROLE),
  validate({ body: approveUserSchema }),
  userController.approveUser
);
router.post(
  '/:id/reject',
  sensitiveWriteRateLimiter,
  requirePermissions(PERMISSIONS.USERS_REJECT),
  validate({ body: rejectUserSchema }),
  userController.rejectUser
);
router.post(
  '/:id/restore',
  sensitiveWriteRateLimiter,
  requirePermissions(PERMISSIONS.USERS_APPROVE),
  userController.restoreUser
);
router.post(
  '/:id/resend-invitation',
  sensitiveWriteRateLimiter,
  requirePermissions(PERMISSIONS.USERS_CREATE),
  userController.resendInvitation
);
router.post(
  '/:id/revoke-sessions',
  sensitiveWriteRateLimiter,
  requirePermissions(PERMISSIONS.USERS_UPDATE),
  userController.revokeSessions
);
router.post(
  '/:id/reset-password',
  sensitiveWriteRateLimiter,
  requirePermissions(PERMISSIONS.USERS_RESET_PASSWORD),
  userController.initiatePasswordReset
);

router.put(
  '/:id',
  sensitiveWriteRateLimiter,
  requirePermissions(PERMISSIONS.USERS_UPDATE),
  validate({ body: updateUserSchema }),
  userController.updateUser
);
router.patch(
  '/:id',
  sensitiveWriteRateLimiter,
  requirePermissions(PERMISSIONS.USERS_UPDATE),
  validate({ body: updateUserSchema }),
  userController.updateUser
);
router.patch(
  '/:id/role',
  sensitiveWriteRateLimiter,
  requirePermissions(PERMISSIONS.USERS_ASSIGN_ROLE),
  validate({ body: changeRoleSchema }),
  userController.changeRole
);
router.patch(
  '/:id/status',
  sensitiveWriteRateLimiter,
  requirePermissions(PERMISSIONS.USERS_SUSPEND),
  validate({ body: changeStatusSchema }),
  userController.changeStatus
);
router.delete(
  '/:id',
  sensitiveWriteRateLimiter,
  requirePermissions(PERMISSIONS.USERS_DEACTIVATE),
  userController.deleteUser
);

export default router;
