import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.middleware.js';
import { ROLES, requireRoles } from '../../middleware/rbac.middleware.js';
import {
  sensitiveWriteRateLimiter,
  trackerRateLimiter,
} from '../../middleware/rateLimiter.js';
import { validate } from '../../middleware/validate.js';
import { asyncHandler } from '../../shared/utils/asyncHandler.js';
import { sendSuccess } from '../../shared/utils/apiResponse.js';
import * as demoRequestService from './demoRequest.service.js';

const router = Router();

const meta = (req) => ({ requestId: req.requestId || '', ip: req.ip || '' });

// Public Demo Access Request endpoint (rate-limited, strictly validated, separate from user approvals)
router.post(
  '/',
  trackerRateLimiter,
  validate({ body: demoRequestService.createDemoRequestSchema }),
  asyncHandler(async (req, res) => {
    const result = await demoRequestService.submitDemoAccessRequest(req.body, meta(req));
    return sendSuccess(res, result, result.duplicate ? 200 : 201);
  })
);

// Authenticated Admin-only listing and status updates
router.get(
  '/',
  requireAuth,
  requireRoles(ROLES.ADMIN),
  asyncHandler(async (req, res) => {
    const data = await demoRequestService.listDemoAccessRequests(req.user, req.query);
    return sendSuccess(
      res,
      {
        items: data.items,
        responsibleAdmin: data.responsibleAdmin,
      },
      200,
      { pagination: data.pagination }
    );
  })
);

router.patch(
  '/:id/status',
  requireAuth,
  requireRoles(ROLES.ADMIN),
  sensitiveWriteRateLimiter,
  validate({ body: demoRequestService.updateDemoRequestStatusSchema }),
  asyncHandler(async (req, res) => {
    const request = await demoRequestService.updateDemoAccessRequestStatus(
      req.user,
      req.params.id,
      req.body,
      meta(req)
    );
    return sendSuccess(res, { request });
  })
);

export default router;
