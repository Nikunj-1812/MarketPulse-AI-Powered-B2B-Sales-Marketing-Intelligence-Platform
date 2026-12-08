import { Router } from 'express';
import { optionalAuth, requireAuth } from '../../middleware/auth.middleware.js';
import { trackerRateLimiter } from '../../middleware/rateLimiter.js';
import { validate } from '../../middleware/validate.js';
import * as activityController from './activity.controller.js';
import { recordActivitySchema } from './activity.validation.js';

const router = Router();

// Public demo website endpoints (rate-limited & strictly validated)
router.get('/demo-companies', trackerRateLimiter, activityController.listDemoCompanies);
router.post(
  '/',
  trackerRateLimiter,
  optionalAuth,
  validate({ body: recordActivitySchema }),
  activityController.recordActivity
);

// Protected internal activity timeline listing
router.get('/', requireAuth, activityController.listActivities);

export default router;
