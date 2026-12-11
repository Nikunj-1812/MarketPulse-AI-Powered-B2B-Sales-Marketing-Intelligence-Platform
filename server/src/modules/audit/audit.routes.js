import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.middleware.js';
import {
  getPermissionMatrix,
  PERMISSIONS,
  requirePermissions,
} from '../../middleware/rbac.middleware.js';
import { asyncHandler } from '../../shared/utils/asyncHandler.js';
import { sendSuccess } from '../../shared/utils/apiResponse.js';
import { listAuditLogs } from './audit.service.js';

const router = Router();

router.use(requireAuth);

router.get(
  '/audit-logs',
  requirePermissions(PERMISSIONS.AUDIT_LOGS_VIEW),
  asyncHandler(async (req, res) => {
    const data = await listAuditLogs(req.query);
    return sendSuccess(res, { items: data.items }, 200, { pagination: data.pagination });
  })
);

router.get(
  '/roles-permissions',
  requirePermissions(PERMISSIONS.USERS_VIEW),
  asyncHandler(async (_req, res) => {
    return sendSuccess(res, getPermissionMatrix());
  })
);

export default router;
