import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.middleware.js';
import { ROLES, requireRoles } from '../../middleware/rbac.middleware.js';
import { validate } from '../../middleware/validate.js';
import * as campaignController from './campaign.controller.js';
import {
  audienceCriteriaSchema,
  bulkCampaignIdsSchema,
  createCampaignSchema,
  manageCampaignAccountsSchema,
  simulateEngagementSchema,
  updateCampaignSchema,
} from './campaign.validation.js';

const router = Router();

router.use(requireAuth);

router.post(
  '/preview-audience',
  requireRoles(ROLES.ADMIN, ROLES.MARKETING_MANAGER),
  validate({ body: audienceCriteriaSchema }),
  campaignController.previewAudience
);

router.get(
  '/',
  requireRoles(ROLES.ADMIN, ROLES.MARKETING_MANAGER, ROLES.SALES_MANAGER),
  campaignController.listCampaigns
);

router.post(
  '/bulk-archive',
  requireRoles(ROLES.ADMIN, ROLES.MARKETING_MANAGER),
  validate({ body: bulkCampaignIdsSchema }),
  campaignController.bulkArchive
);

router.post(
  '/',
  requireRoles(ROLES.ADMIN, ROLES.MARKETING_MANAGER),
  validate({ body: createCampaignSchema }),
  campaignController.createCampaign
);

router.get(
  '/:id',
  requireRoles(ROLES.ADMIN, ROLES.MARKETING_MANAGER, ROLES.SALES_MANAGER),
  campaignController.getCampaignDetails
);

router.put(
  '/:id',
  requireRoles(ROLES.ADMIN, ROLES.MARKETING_MANAGER),
  validate({ body: updateCampaignSchema }),
  campaignController.updateCampaign
);

router.patch(
  '/:id',
  requireRoles(ROLES.ADMIN, ROLES.MARKETING_MANAGER),
  validate({ body: updateCampaignSchema }),
  campaignController.updateCampaign
);

router.post(
  '/:id/accounts',
  requireRoles(ROLES.ADMIN, ROLES.MARKETING_MANAGER),
  validate({ body: manageCampaignAccountsSchema }),
  campaignController.addAccounts
);

router.post(
  '/:id/sync-audience',
  requireRoles(ROLES.ADMIN, ROLES.MARKETING_MANAGER),
  campaignController.syncAudience
);

router.delete(
  '/:id/accounts/:companyId',
  requireRoles(ROLES.ADMIN, ROLES.MARKETING_MANAGER),
  campaignController.removeAccount
);

router.post(
  '/:id/simulate-engagement',
  requireRoles(ROLES.ADMIN, ROLES.MARKETING_MANAGER),
  validate({ body: simulateEngagementSchema }),
  campaignController.simulateEngagement
);

router.delete(
  '/:id',
  requireRoles(ROLES.ADMIN, ROLES.MARKETING_MANAGER),
  campaignController.archiveCampaign
);

export default router;
