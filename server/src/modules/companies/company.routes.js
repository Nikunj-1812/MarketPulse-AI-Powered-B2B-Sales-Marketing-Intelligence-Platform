import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.middleware.js';
import { ROLES, requireRoles } from '../../middleware/rbac.middleware.js';
import { validate } from '../../middleware/validate.js';
import * as companyController from './company.controller.js';
import {
  bulkArchiveCompaniesSchema,
  createCompanySchema,
  updateCompanySchema,
} from './company.validation.js';

const router = Router();

router.use(requireAuth);

router.get('/', companyController.listCompanies);
router.post(
  '/bulk-archive',
  requireRoles(ROLES.ADMIN, ROLES.SALES_MANAGER),
  validate({ body: bulkArchiveCompaniesSchema }),
  companyController.bulkArchive
);
router.post(
  '/',
  requireRoles(ROLES.ADMIN, ROLES.SALES_MANAGER),
  validate({ body: createCompanySchema }),
  companyController.createCompany
);
router.get('/:id', companyController.getCompanyDetails);
router.put(
  '/:id',
  requireRoles(ROLES.ADMIN, ROLES.SALES_MANAGER),
  validate({ body: updateCompanySchema }),
  companyController.updateCompany
);
router.patch(
  '/:id',
  requireRoles(ROLES.ADMIN, ROLES.SALES_MANAGER),
  validate({ body: updateCompanySchema }),
  companyController.updateCompany
);
router.delete(
  '/:id',
  requireRoles(ROLES.ADMIN, ROLES.SALES_MANAGER),
  companyController.deleteOrArchiveCompany
);
router.post(
  '/:id/restore',
  requireRoles(ROLES.ADMIN, ROLES.SALES_MANAGER),
  companyController.restoreCompany
);
router.post(
  '/:id/recalculate-intent',
  requireRoles(ROLES.ADMIN, ROLES.SALES_MANAGER),
  companyController.recalculateIntent
);

export default router;
