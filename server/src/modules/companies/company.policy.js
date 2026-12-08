import { ROLES } from '../../middleware/rbac.middleware.js';
import { AppError } from '../../shared/errors/AppError.js';
import { Lead } from '../leads/lead.model.js';
import { Company } from './company.model.js';

export async function getSalesRepAccessibleCompanyIds(userId) {
  const [assignedCompanies, leadCompanyIds] = await Promise.all([
    Company.find({ assignedTo: userId, isArchived: false }).distinct('_id'),
    Lead.find({ assignedTo: userId }).distinct('companyId'),
  ]);

  const map = new Map();
  for (const id of [...assignedCompanies, ...leadCompanyIds]) {
    if (id) map.set(String(id), id);
  }
  return Array.from(map.values());
}

export async function buildCompanyScopeFilter(user, { includeArchived = false } = {}) {
  const base = includeArchived ? {} : { isArchived: false };

  if (
    user.role === ROLES.ADMIN ||
    user.role === ROLES.SALES_MANAGER ||
    user.role === ROLES.MARKETING_MANAGER
  ) {
    return base;
  }

  // Sales Representative: scoped strictly to assigned companies or companies linked to assigned leads
  const allowedIds = await getSalesRepAccessibleCompanyIds(user._id);
  return {
    ...base,
    _id: { $in: allowedIds },
  };
}

export async function assertCanAccessCompany(user, company) {
  if (!company) {
    throw new AppError('Company not found.', 404, 'NOT_FOUND');
  }

  if (
    user.role === ROLES.ADMIN ||
    user.role === ROLES.SALES_MANAGER ||
    user.role === ROLES.MARKETING_MANAGER
  ) {
    return true;
  }

  if (company.assignedTo && String(company.assignedTo._id || company.assignedTo) === String(user._id)) {
    return true;
  }

  const hasAssignedLead = await Lead.exists({
    companyId: company._id,
    assignedTo: user._id,
  });

  if (hasAssignedLead) {
    return true;
  }

  throw new AppError(
    'You are not authorized to access this company account.',
    403,
    'FORBIDDEN'
  );
}
