import { ROLES } from '../../middleware/rbac.middleware.js';
import { AppError } from '../../shared/errors/AppError.js';
import { assertObjectId } from '../../shared/utils/objectId.js';
import {
  buildPaginationMeta,
  escapeRegex,
  parsePagination,
} from '../../shared/utils/pagination.js';
import { Company } from '../companies/company.model.js';
import {
  assertCanAccessCompany,
  getSalesRepAccessibleCompanyIds,
} from '../companies/company.policy.js';
import { Lead } from '../leads/lead.model.js';
import { Contact } from './contact.model.js';

const CONTACT_SORT_ALLOWLIST = new Set([
  'createdAt',
  'firstName',
  'lastName',
  'email',
  'designation',
]);

export async function listContacts(user, query = {}) {
  const { page, limit, skip } = parsePagination(query, 10, 100);
  const filter = {};

  if (user.role === ROLES.SALES_REP) {
    const allowedCompanyIds = await getSalesRepAccessibleCompanyIds(user._id);
    if (query.companyId) {
      const requestedId = assertObjectId(query.companyId, 'Company ID');
      const isAllowed = allowedCompanyIds.some(
        (id) => String(id) === String(requestedId)
      );
      if (!isAllowed) {
        throw new AppError(
          'You are not authorized to view contacts for this company.',
          403,
          'FORBIDDEN'
        );
      }
      filter.companyId = requestedId;
    } else {
      filter.companyId = { $in: allowedCompanyIds };
    }
  } else if (query.companyId) {
    filter.companyId = assertObjectId(query.companyId, 'Company ID');
  } else {
    const activeCompanyIds = await Company.find({ isArchived: false }).distinct('_id');
    filter.companyId = { $in: activeCompanyIds };
  }

  if (query.search) {
    const safe = escapeRegex(query.search.trim());
    filter.$or = [
      { firstName: { $regex: safe, $options: 'i' } },
      { lastName: { $regex: safe, $options: 'i' } },
      { email: { $regex: safe, $options: 'i' } },
      { designation: { $regex: safe, $options: 'i' } },
    ];
  }

  const sortBy = CONTACT_SORT_ALLOWLIST.has(query.sortBy)
    ? query.sortBy
    : 'createdAt';
  const sortOrder = query.sortOrder === 'asc' ? 1 : -1;

  const [items, total] = await Promise.all([
    Contact.find(filter)
      .populate('companyId', 'name industry location intentScore intentLevel isArchived')
      .sort({ [sortBy]: sortOrder })
      .skip(skip)
      .limit(limit)
      .lean(),
    Contact.countDocuments(filter),
  ]);

  return {
    items,
    pagination: buildPaginationMeta(total, page, limit),
  };
}

export async function getContactById(user, contactId) {
  const objId = assertObjectId(contactId, 'Contact ID');
  const contact = await Contact.findById(objId).populate(
    'companyId',
    'name industry location intentScore intentLevel assignedTo isArchived'
  );
  if (!contact) {
    throw new AppError('Contact not found.', 404, 'NOT_FOUND');
  }

  if (contact.companyId) {
    await assertCanAccessCompany(user, contact.companyId);
  }

  return contact.toJSON();
}

export async function createContact(user, payload) {
  const companyObjId = assertObjectId(payload.companyId, 'Company ID');
  const company = await Company.findById(companyObjId);
  if (!company || company.isArchived) {
    throw new AppError('Associated company not found or archived.', 404, 'COMPANY_NOT_FOUND');
  }

  await assertCanAccessCompany(user, company);

  const contact = await Contact.create({
    firstName: payload.firstName,
    lastName: payload.lastName,
    email: payload.email.toLowerCase(),
    phone: payload.phone || '',
    designation: payload.designation,
    companyId: company._id,
    createdBy: user._id,
  });

  const populated = await Contact.findById(contact._id).populate(
    'companyId',
    'name industry location intentScore intentLevel'
  );
  return populated.toJSON();
}

export async function updateContact(user, contactId, payload) {
  const objId = assertObjectId(contactId, 'Contact ID');
  const contact = await Contact.findById(objId);
  if (!contact) {
    throw new AppError('Contact not found.', 404, 'NOT_FOUND');
  }

  const currentCompany = await Company.findById(contact.companyId);
  if (currentCompany) {
    await assertCanAccessCompany(user, currentCompany);
  }

  if (payload.companyId && String(payload.companyId) !== String(contact.companyId)) {
    const nextCompanyId = assertObjectId(payload.companyId, 'Company ID');
    const nextCompany = await Company.findById(nextCompanyId);
    if (!nextCompany || nextCompany.isArchived) {
      throw new AppError('Target company not found or archived.', 404, 'COMPANY_NOT_FOUND');
    }
    await assertCanAccessCompany(user, nextCompany);
    contact.companyId = nextCompany._id;
  }

  for (const field of ['firstName', 'lastName', 'phone', 'designation']) {
    if (payload[field] !== undefined) {
      contact[field] = payload[field];
    }
  }
  if (payload.email !== undefined) {
    contact.email = payload.email.toLowerCase();
  }

  await contact.save();
  const populated = await Contact.findById(contact._id).populate(
    'companyId',
    'name industry location intentScore intentLevel'
  );
  return populated.toJSON();
}

export async function deleteContact(contactId) {
  const objId = assertObjectId(contactId, 'Contact ID');
  const contact = await Contact.findByIdAndDelete(objId);
  if (!contact) {
    throw new AppError('Contact not found.', 404, 'NOT_FOUND');
  }

  // Safely detach deleted contact from existing leads
  await Lead.updateMany({ contactId: objId }, { $set: { contactId: null } });

  return { id: objId.toString(), deleted: true };
}

export async function bulkDeleteContacts(ids = []) {
  const objIds = ids.map((id) => assertObjectId(id, 'Contact ID'));
  const result = await Contact.deleteMany({ _id: { $in: objIds } });
  await Lead.updateMany(
    { contactId: { $in: objIds } },
    { $set: { contactId: null } }
  );
  return { deletedCount: result.deletedCount || 0 };
}
