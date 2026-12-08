import crypto from 'node:crypto';
import { ROLES } from '../../middleware/rbac.middleware.js';
import { AppError } from '../../shared/errors/AppError.js';
import { assertObjectId } from '../../shared/utils/objectId.js';
import {
  buildPaginationMeta,
  escapeRegex,
  parsePagination,
} from '../../shared/utils/pagination.js';
import { Activity } from '../activities/activity.model.js';
import { CampaignAccount } from '../campaigns/campaignAccount.model.js';
import { Contact } from '../contacts/contact.model.js';
import { getCompanyScoreBreakdown, recalculateCompanyIntent } from '../intent/intent.service.js';
import { Lead } from '../leads/lead.model.js';
import { Task } from '../tasks/task.model.js';
import { User } from '../users/user.model.js';
import { Company } from './company.model.js';
import { assertCanAccessCompany, buildCompanyScopeFilter } from './company.policy.js';

const SORT_ALLOWLIST = new Set([
  'intentScore',
  'annualRevenue',
  'createdAt',
  'updatedAt',
  'name',
  'employeeCount',
]);

function buildDemoVisitorKey(name) {
  const slug = String(name)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 36);
  return `${slug || 'company'}-${crypto.randomBytes(2).toString('hex')}`;
}

async function validateAssignee(assignedTo) {
  if (!assignedTo) return null;
  const userObjId = assertObjectId(assignedTo, 'Assigned User ID');
  const assignee = await User.findById(userObjId);
  if (!assignee || assignee.status !== 'Active') {
    throw new AppError('Assigned representative not found or inactive.', 400, 'INVALID_ASSIGNEE');
  }
  if (![ROLES.SALES_REP, ROLES.SALES_MANAGER, ROLES.ADMIN].includes(assignee.role)) {
    throw new AppError(
      'Companies can only be assigned to Sales Representatives or Sales Managers.',
      400,
      'INVALID_ASSIGNEE_ROLE'
    );
  }
  return assignee._id;
}

export async function listCompanies(user, query = {}) {
  const { page, limit, skip } = parsePagination(query, 10, 100);
  const includeArchived =
    query.includeArchived === 'true' &&
    [ROLES.ADMIN, ROLES.SALES_MANAGER].includes(user.role);

  const scopeFilter = await buildCompanyScopeFilter(user, { includeArchived });
  const filter = { ...scopeFilter };

  if (query.search) {
    const safe = escapeRegex(query.search.trim());
    filter.$or = [
      { name: { $regex: safe, $options: 'i' } },
      { location: { $regex: safe, $options: 'i' } },
      { industry: { $regex: safe, $options: 'i' } },
      { website: { $regex: safe, $options: 'i' } },
    ];
  }

  if (query.industry) {
    filter.industry = { $regex: `^${escapeRegex(query.industry.trim())}`, $options: 'i' };
  }

  if (query.location) {
    filter.location = { $regex: escapeRegex(query.location.trim()), $options: 'i' };
  }

  if (query.size) {
    filter.size = String(query.size);
  }

  if (query.status) {
    filter.status = String(query.status);
  }

  if (query.intentLevel) {
    filter.intentLevel = String(query.intentLevel);
  }

  if (query.minIntentScore !== undefined && query.minIntentScore !== '') {
    const minScore = Number(query.minIntentScore);
    if (Number.isFinite(minScore)) {
      filter.intentScore = { $gte: minScore };
    }
  }

  if (query.assignedTo && [ROLES.ADMIN, ROLES.SALES_MANAGER].includes(user.role)) {
    filter.assignedTo = assertObjectId(query.assignedTo, 'Assigned User ID');
  }

  const sortBy = SORT_ALLOWLIST.has(query.sortBy) ? query.sortBy : 'intentScore';
  const sortOrder = query.sortOrder === 'asc' ? 1 : -1;
  const sortSpec =
    sortBy === 'intentScore'
      ? { intentScore: sortOrder, annualRevenue: -1, createdAt: -1 }
      : { [sortBy]: sortOrder, createdAt: -1 };

  const [items, total, industries, locations] = await Promise.all([
    Company.find(filter)
      .populate('assignedTo', 'name email role')
      .sort(sortSpec)
      .skip(skip)
      .limit(limit)
      .lean(),
    Company.countDocuments(filter),
    Company.distinct('industry', scopeFilter),
    Company.distinct('location', scopeFilter),
  ]);

  return {
    items,
    filterOptions: {
      industries: industries.filter(Boolean).sort(),
      locations: locations.filter(Boolean).sort(),
    },
    pagination: buildPaginationMeta(total, page, limit),
  };
}

export async function createCompany(user, payload) {
  const assignedTo = await validateAssignee(payload.assignedTo);

  const company = await Company.create({
    name: payload.name,
    website: payload.website || '',
    industry: payload.industry,
    location: payload.location,
    employeeCount: payload.employeeCount,
    annualRevenue: payload.annualRevenue,
    size: payload.size,
    status: payload.status || 'Prospect',
    assignedTo,
    createdBy: user._id,
    demoVisitorKey: buildDemoVisitorKey(payload.name),
  });

  const populated = await Company.findById(company._id).populate(
    'assignedTo',
    'name email role'
  );
  return populated.toJSON();
}

export async function getCompanyDetails(user, companyId) {
  const objId = assertObjectId(companyId, 'Company ID');
  const company = await Company.findById(objId)
    .populate('assignedTo', 'name email role jobTitle')
    .populate('createdBy', 'name email role');

  if (!company || (company.isArchived && ![ROLES.ADMIN, ROLES.SALES_MANAGER].includes(user.role))) {
    throw new AppError('Company not found.', 404, 'NOT_FOUND');
  }

  await assertCanAccessCompany(user, company);

  const leadFilter =
    user.role === ROLES.SALES_REP
      ? { companyId: company._id, assignedTo: user._id }
      : { companyId: company._id };

  const taskFilter =
    user.role === ROLES.SALES_REP
      ? { companyId: company._id, $or: [{ assignedTo: user._id }, { createdBy: user._id }] }
      : { companyId: company._id };

  const [
    intentBreakdown,
    contacts,
    leads,
    activities,
    tasks,
    campaignMemberships,
  ] = await Promise.all([
    getCompanyScoreBreakdown(company._id),
    Contact.find({ companyId: company._id }).sort({ createdAt: -1 }).lean(),
    Lead.find(leadFilter)
      .populate('contactId', 'firstName lastName email designation')
      .populate('assignedTo', 'name email role')
      .sort({ createdAt: -1 })
      .lean(),
    Activity.find({ companyId: company._id })
      .sort({ occurredAt: -1 })
      .limit(50)
      .lean(),
    Task.find(taskFilter)
      .populate('assignedTo', 'name email role')
      .sort({ dueAt: 1 })
      .lean(),
    user.role === ROLES.SALES_REP
      ? Promise.resolve([])
      : CampaignAccount.find({ companyId: company._id })
          .populate({
            path: 'campaignId',
            match: { isArchived: false },
            select: 'name status startDate endDate minimumIntentScore targetIndustry targetLocation',
          })
          .lean(),
  ]);

  const now = Date.now();
  const tasksWithDerivedOverdue = tasks.map((t) => ({
    ...t,
    effectiveStatus:
      t.status !== 'Completed' && new Date(t.dueAt).getTime() < now
        ? 'Overdue'
        : t.status,
  }));

  const campaigns = campaignMemberships
    .filter((m) => m.campaignId)
    .map((m) => ({
      membershipId: m._id,
      selectionMode: m.selectionMode,
      intentScoreAtEntry: m.intentScoreAtEntry,
      addedAt: m.createdAt,
      campaign: m.campaignId,
    }));

  return {
    company: company.toJSON(),
    intentBreakdown,
    contacts,
    leads,
    activities,
    tasks: tasksWithDerivedOverdue,
    campaigns,
    summary: {
      contactsCount: contacts.length,
      leadsCount: leads.length,
      activitiesCount: activities.length,
      tasksCount: tasksWithDerivedOverdue.length,
      campaignsCount: campaigns.length,
    },
  };
}

export async function updateCompany(companyId, payload) {
  const objId = assertObjectId(companyId, 'Company ID');
  const company = await Company.findById(objId);

  if (!company) {
    throw new AppError('Company not found.', 404, 'NOT_FOUND');
  }

  if (payload.assignedTo !== undefined) {
    company.assignedTo = payload.assignedTo
      ? await validateAssignee(payload.assignedTo)
      : null;
  }

  const editableFields = [
    'name',
    'website',
    'industry',
    'location',
    'employeeCount',
    'annualRevenue',
    'size',
    'status',
  ];

  for (const field of editableFields) {
    if (payload[field] !== undefined) {
      company[field] = payload[field];
    }
  }

  if (!company.demoVisitorKey) {
    company.demoVisitorKey = buildDemoVisitorKey(company.name);
  }

  await company.save();
  const populated = await Company.findById(company._id).populate(
    'assignedTo',
    'name email role'
  );
  return populated.toJSON();
}

export async function archiveCompany(companyId) {
  const objId = assertObjectId(companyId, 'Company ID');
  const company = await Company.findById(objId);
  if (!company) {
    throw new AppError('Company not found.', 404, 'NOT_FOUND');
  }

  company.isArchived = true;
  company.archivedAt = new Date();
  await company.save();

  return {
    id: company._id.toString(),
    archived: true,
    archivedAt: company.archivedAt,
  };
}

export async function restoreCompany(companyId) {
  const objId = assertObjectId(companyId, 'Company ID');
  const company = await Company.findById(objId);
  if (!company) {
    throw new AppError('Company not found.', 404, 'NOT_FOUND');
  }

  company.isArchived = false;
  company.archivedAt = null;
  await company.save();

  return company.toJSON();
}

export async function recalculateCompanyScore(companyId) {
  const objId = assertObjectId(companyId, 'Company ID');
  const result = await recalculateCompanyIntent(objId);
  if (!result) {
    throw new AppError('Company not found.', 404, 'NOT_FOUND');
  }
  return result;
}

export async function bulkArchiveCompanies(ids = []) {
  const objIds = ids.map((id) => assertObjectId(id, 'Company ID'));
  const result = await Company.updateMany(
    { _id: { $in: objIds }, isArchived: false },
    { $set: { isArchived: true, archivedAt: new Date() } }
  );
  return {
    archivedCount: result.modifiedCount || 0,
  };
}
