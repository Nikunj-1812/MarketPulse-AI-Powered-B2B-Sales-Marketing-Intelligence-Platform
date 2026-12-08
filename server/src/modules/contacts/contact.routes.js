import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.middleware.js';
import { ROLES, requireRoles } from '../../middleware/rbac.middleware.js';
import { validate } from '../../middleware/validate.js';
import * as contactController from './contact.controller.js';
import {
  bulkDeleteContactsSchema,
  createContactSchema,
  updateContactSchema,
} from './contact.validation.js';

const router = Router();

router.use(requireAuth);

router.get('/', contactController.listContacts);
router.get('/:id', contactController.getContact);
router.post(
  '/bulk-delete',
  requireRoles(ROLES.ADMIN, ROLES.SALES_MANAGER),
  validate({ body: bulkDeleteContactsSchema }),
  contactController.bulkDelete
);
router.post(
  '/',
  requireRoles(ROLES.ADMIN, ROLES.SALES_MANAGER, ROLES.SALES_REP),
  validate({ body: createContactSchema }),
  contactController.createContact
);
router.put(
  '/:id',
  requireRoles(ROLES.ADMIN, ROLES.SALES_MANAGER, ROLES.SALES_REP),
  validate({ body: updateContactSchema }),
  contactController.updateContact
);
router.patch(
  '/:id',
  requireRoles(ROLES.ADMIN, ROLES.SALES_MANAGER, ROLES.SALES_REP),
  validate({ body: updateContactSchema }),
  contactController.updateContact
);
router.delete(
  '/:id',
  requireRoles(ROLES.ADMIN, ROLES.SALES_MANAGER),
  contactController.deleteContact
);

export default router;
