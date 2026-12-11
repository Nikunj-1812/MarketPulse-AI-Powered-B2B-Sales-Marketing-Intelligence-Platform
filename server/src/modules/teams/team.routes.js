import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.middleware.js';
import { PERMISSIONS, requirePermissions } from '../../middleware/rbac.middleware.js';
import { sensitiveWriteRateLimiter } from '../../middleware/rateLimiter.js';
import { validate } from '../../middleware/validate.js';
import { asyncHandler } from '../../shared/utils/asyncHandler.js';
import { sendSuccess } from '../../shared/utils/apiResponse.js';
import * as teamService from './team.service.js';

const router = Router();
router.use(requireAuth);

const meta = (req) => ({ requestId: req.requestId || '', ip: req.ip || '' });

router.get(
  '/',
  requirePermissions(PERMISSIONS.TEAMS_VIEW),
  asyncHandler(async (req, res) => {
    const items = await teamService.listTeams(req.user);
    return sendSuccess(res, { items });
  })
);

router.post(
  '/',
  sensitiveWriteRateLimiter,
  requirePermissions(PERMISSIONS.TEAMS_MANAGE),
  validate({ body: teamService.createTeamSchema }),
  asyncHandler(async (req, res) => {
    const team = await teamService.createTeam(req.user, req.body, meta(req));
    return sendSuccess(res, { team }, 201);
  })
);

router.patch(
  '/:id',
  sensitiveWriteRateLimiter,
  requirePermissions(PERMISSIONS.TEAMS_MANAGE),
  validate({ body: teamService.updateTeamSchema }),
  asyncHandler(async (req, res) => {
    const team = await teamService.updateTeam(req.user, req.params.id, req.body, meta(req));
    return sendSuccess(res, { team });
  })
);

router.post(
  '/:id/members',
  sensitiveWriteRateLimiter,
  requirePermissions(PERMISSIONS.TEAMS_MANAGE),
  validate({ body: teamService.memberSchema }),
  asyncHandler(async (req, res) => {
    const team = await teamService.addTeamMember(req.user, req.params.id, req.body.userId, meta(req));
    return sendSuccess(res, { team });
  })
);

router.delete(
  '/:id/members/:userId',
  sensitiveWriteRateLimiter,
  requirePermissions(PERMISSIONS.TEAMS_MANAGE),
  asyncHandler(async (req, res) => {
    const team = await teamService.removeTeamMember(req.user, req.params.id, req.params.userId, meta(req));
    return sendSuccess(res, { team });
  })
);

export default router;
