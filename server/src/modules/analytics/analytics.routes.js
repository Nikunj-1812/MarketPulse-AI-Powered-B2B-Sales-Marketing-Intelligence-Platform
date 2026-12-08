import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.middleware.js';
import { validate } from '../../middleware/validate.js';
import * as analyticsController from './analytics.controller.js';
import { analyticsQuerySchema } from './analytics.validation.js';

const router = Router();

router.use(requireAuth);
router.get(
  '/dashboard',
  validate({ query: analyticsQuerySchema }),
  analyticsController.getDashboard
);

export default router;
