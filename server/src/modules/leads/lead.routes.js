import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.middleware.js';
import { ROLES, requireRoles } from '../../middleware/rbac.middleware.js';
import { validate } from '../../middleware/validate.js';
import * as leadController from './lead.controller.js';
import {
  addLeadNoteSchema,
  bulkUpdateLeadsSchema,
  createLeadSchema,
  updateLeadSchema,
} from './lead.validation.js';

const router = Router();

router.use(requireAuth);

router.get('/', leadController.listLeads);
router.get('/:id', leadController.getLead);
router.post(
  '/bulk-update',
  requireRoles(ROLES.ADMIN, ROLES.SALES_MANAGER, ROLES.SALES_REP),
  validate({ body: bulkUpdateLeadsSchema }),
  leadController.bulkUpdate
);
router.post(
  '/',
  requireRoles(ROLES.ADMIN, ROLES.SALES_MANAGER, ROLES.SALES_REP),
  validate({ body: createLeadSchema }),
  leadController.createLead
);
router.put(
  '/:id',
  requireRoles(ROLES.ADMIN, ROLES.SALES_MANAGER, ROLES.SALES_REP),
  validate({ body: updateLeadSchema }),
  leadController.updateLead
);
router.patch(
  '/:id',
  requireRoles(ROLES.ADMIN, ROLES.SALES_MANAGER, ROLES.SALES_REP),
  validate({ body: updateLeadSchema }),
  leadController.updateLead
);
router.post(
  '/:id/notes',
  requireRoles(ROLES.ADMIN, ROLES.SALES_MANAGER, ROLES.SALES_REP),
  validate({ body: addLeadNoteSchema }),
  leadController.addNote
);
router.delete(
  '/:id',
  requireRoles(ROLES.ADMIN, ROLES.SALES_MANAGER),
  leadController.deleteLead
);

export default router;
