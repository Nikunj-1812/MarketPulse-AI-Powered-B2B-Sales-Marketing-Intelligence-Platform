import { ROLES } from '../../middleware/rbac.middleware.js';
import { AppError } from '../../shared/errors/AppError.js';
import { assertObjectId } from '../../shared/utils/objectId.js';
import {
  buildPaginationMeta,
  escapeRegex,
  parsePagination,
} from '../../shared/utils/pagination.js';
import { Campaign } from '../campaigns/campaign.model.js';
import { CampaignAccount } from '../campaigns/campaignAccount.model.js';
import { Company } from '../companies/company.model.js';
import { assertCanAccessCompany } from '../companies/company.policy.js';
import { Contact } from '../contacts/contact.model.js';
import {
  createNotification,
  notifyRecipients,
} from '../notifications/notification.service.js';
import { User } from '../users/user.model.js';
import { Lead } from './lead.model.js';

const SORT_ALLOWLIST = new Set([
  'createdAt',
  'updatedAt',
  'estimatedValue',
  'followUpAt',
  'status',
]);

async function resolveContactForCompany(contactId, companyObjId) {
  if (!contactId) return null;
  const contactObjId = assertObjectId(contactId, 'Contact ID');
  const contact = await Contact.findById(contactObjId);
  if (!contact) {
    throw new AppError('Associated contact not found.', 404, 'CONTACT_NOT_FOUND');
  }
  if (String(contact.companyId) !== String(companyObjId)) {
    throw new AppError(
      'Selected contact does not belong to the chosen company.',
      400,
      'CONTACT_COMPANY_MISMATCH'
    );
  }
  return contact._id;
}

async function resolveSalesAssignee(assignedToId) {
  if (!assignedToId) return null;
  const userObjId = assertObjectId(assignedToId, 'Assignee User ID');
  const user = await User.findById(userObjId);
  if (!user || user.status !== 'Active') {
    throw new AppError('Assigned user not found or inactive.', 400, 'INVALID_ASSIGNEE');
  }
  if (![ROLES.SALES_REP, ROLES.SALES_MANAGER, ROLES.ADMIN].includes(user.role)) {
    throw new AppError(
      'Leads can only be assigned to active Sales Representatives or Managers.',
      400,
      'INVALID_ASSIGNEE_ROLE'
    );
  }
  return user;
}

export async function evaluateCampaignTargetsForCompany(companyId, explicitCampaignId = null) {
  const memberships = await CampaignAccount.find({ companyId }).select('campaignId').lean();
  const campaignIds = Array.from(
    new Set([
      ...memberships.map((m) => String(m.campaignId)),
      ...(explicitCampaignId ? [String(explicitCampaignId)] : []),
    ])
  );

  if (!campaignIds.length) return;

  const campaigns = await Campaign.find({
    _id: { $in: campaignIds },
    isArchived: false,
  }).lean();

  const admins = await User.find({ role: ROLES.ADMIN, status: 'Active' })
    .select('_id')
    .lean();

  for (const campaign of campaigns) {
    const targetCompanyIds = await CampaignAccount.find({
      campaignId: campaign._id,
    }).distinct('companyId');

    const convertedCount = await Lead.countDocuments({
      status: 'Converted',
      $or: [
        { campaignId: campaign._id },
        ...(targetCompanyIds.length ? [{ companyId: { $in: targetCompanyIds } }] : []),
      ],
    });

    const goal = campaign.targetConversions || 3;
    if (convertedCount >= goal) {
      const recipients = [
        campaign.createdBy,
        ...admins.map((a) => a._id),
      ];
      await notifyRecipients(recipients, {
        type: 'CAMPAIGN_TARGET_REACHED',
        title: `Campaign Target Reached: ${campaign.name}`,
        message: `Campaign "${campaign.name}" has reached ${convertedCount}/${goal} converted leads across targeted accounts.`,
        relatedEntityType: 'Campaign',
        relatedEntityId: campaign._id,
        dedupeKey: `campaign-target:${campaign._id.toString()}:${goal}`,
      });
    }
  }
}

export async function listLeads(user, query = {}) {
  const { page, limit, skip } = parsePagination(query, 10, 100);
  const filter = {};

  if (user.role === ROLES.SALES_REP) {
    filter.assignedTo = user._id;
  } else if (query.assignedTo) {
    if (query.assignedTo === 'unassigned') {
      filter.assignedTo = null;
    } else {
      filter.assignedTo = assertObjectId(query.assignedTo, 'Assigned User ID');
    }
  }

  if (query.status) {
    filter.status = String(query.status);
  }

  if (query.source) {
    filter.source = String(query.source);
  }

  if (query.companyId) {
    filter.companyId = assertObjectId(query.companyId, 'Company ID');
  }

  if (query.campaignId) {
    filter.campaignId = assertObjectId(query.campaignId, 'Campaign ID');
  }

  if (query.search) {
    const safe = escapeRegex(query.search.trim());
    const matchingCompanies = await Company.find({
      name: { $regex: safe, $options: 'i' },
    }).distinct('_id');

    filter.$or = [
      { title: { $regex: safe, $options: 'i' } },
      ...(matchingCompanies.length ? [{ companyId: { $in: matchingCompanies } }] : []),
    ];
  }

  const sortBy = SORT_ALLOWLIST.has(query.sortBy) ? query.sortBy : 'createdAt';
  const sortOrder = query.sortOrder === 'asc' ? 1 : -1;

  const [items, total] = await Promise.all([
    Lead.find(filter)
      .populate('companyId', 'name industry location intentScore intentLevel status')
      .populate('contactId', 'firstName lastName email phone designation')
      .populate('assignedTo', 'name email role')
      .populate('campaignId', 'name status')
      .sort({ [sortBy]: sortOrder })
      .skip(skip)
      .limit(limit)
      .lean(),
    Lead.countDocuments(filter),
  ]);

  return {
    items,
    pagination: buildPaginationMeta(total, page, limit),
  };
}

export async function getLeadById(user, leadId) {
  const objId = assertObjectId(leadId, 'Lead ID');
  const lead = await Lead.findById(objId)
    .populate('companyId', 'name industry location intentScore intentLevel status')
    .populate('contactId', 'firstName lastName email phone designation')
    .populate('assignedTo', 'name email role')
    .populate('createdBy', 'name email role')
    .populate('campaignId', 'name status');

  if (!lead) {
    throw new AppError('Lead not found.', 404, 'NOT_FOUND');
  }

  if (
    user.role === ROLES.SALES_REP &&
    String(lead.assignedTo?._id || lead.assignedTo) !== String(user._id)
  ) {
    throw new AppError('You are not authorized to access this lead.', 403, 'FORBIDDEN');
  }

  return lead.toJSON();
}

export async function createLead(user, payload) {
  const companyObjId = assertObjectId(payload.companyId, 'Company ID');
  const company = await Company.findById(companyObjId);
  if (!company || company.isArchived) {
    throw new AppError('Associated company not found or archived.', 404, 'COMPANY_NOT_FOUND');
  }

  if (user.role === ROLES.SALES_REP) {
    await assertCanAccessCompany(user, company);
  }

  const contactId = await resolveContactForCompany(payload.contactId, company._id);

  let assigneeId = null;
  if (user.role === ROLES.SALES_REP) {
    assigneeId = user._id;
  } else if (payload.assignedTo) {
    const assignee = await resolveSalesAssignee(payload.assignedTo);
    assigneeId = assignee._id;
  } else if (company.assignedTo) {
    assigneeId = company.assignedTo;
  }

  let campaignId = null;
  if (payload.campaignId) {
    const campObjId = assertObjectId(payload.campaignId, 'Campaign ID');
    const exists = await Campaign.exists({ _id: campObjId, isArchived: false });
    if (!exists) {
      throw new AppError('Referenced campaign not found.', 404, 'CAMPAIGN_NOT_FOUND');
    }
    campaignId = campObjId;
  }

  const status = payload.status || 'New';
  const notes = payload.note
    ? [
        {
          content: payload.note,
          authorId: user._id,
          authorName: user.name,
          createdAt: new Date(),
        },
      ]
    : [];

  const lead = await Lead.create({
    title: payload.title,
    companyId: company._id,
    contactId,
    assignedTo: assigneeId,
    createdBy: user._id,
    campaignId,
    source: payload.source || 'Outbound Sales',
    status,
    estimatedValue: payload.estimatedValue ?? 0,
    notes,
    followUpAt: payload.followUpAt ? new Date(payload.followUpAt) : null,
    convertedAt: status === 'Converted' ? new Date() : null,
    lostReason: status === 'Lost' ? payload.lostReason || '' : '',
  });

  if (assigneeId && String(assigneeId) !== String(user._id)) {
    await createNotification({
      recipientId: assigneeId,
      type: 'LEAD_ASSIGNED',
      title: `New Lead Assigned: ${lead.title}`,
      message: `You have been assigned "${lead.title}" for ${company.name}.`,
      relatedEntityType: 'Lead',
      relatedEntityId: lead._id,
      dedupeKey: `lead-assigned:${lead._id.toString()}:${assigneeId.toString()}`,
    });
  }

  if (status === 'Converted') {
    await evaluateCampaignTargetsForCompany(company._id, campaignId);
  }

  return getLeadById(user, lead._id.toString());
}

export async function updateLead(user, leadId, payload) {
  const objId = assertObjectId(leadId, 'Lead ID');
  const lead = await Lead.findById(objId);
  if (!lead) {
    throw new AppError('Lead not found.', 404, 'NOT_FOUND');
  }

  if (user.role === ROLES.SALES_REP) {
    if (String(lead.assignedTo) !== String(user._id)) {
      throw new AppError('You can only update leads assigned to you.', 403, 'FORBIDDEN');
    }
    if (
      payload.assignedTo !== undefined &&
      String(payload.assignedTo) !== String(user._id)
    ) {
      throw new AppError(
        'Sales Representatives cannot reassign leads to other users.',
        403,
        'FORBIDDEN'
      );
    }
  }

  const previousAssignee = lead.assignedTo ? String(lead.assignedTo) : null;
  const previousStatus = lead.status;

  if (payload.contactId !== undefined) {
    lead.contactId = payload.contactId
      ? await resolveContactForCompany(payload.contactId, lead.companyId)
      : null;
  }

  if (payload.assignedTo !== undefined && user.role !== ROLES.SALES_REP) {
    if (payload.assignedTo === null || payload.assignedTo === '') {
      lead.assignedTo = null;
    } else {
      const assignee = await resolveSalesAssignee(payload.assignedTo);
      lead.assignedTo = assignee._id;
    }
  }

  if (payload.campaignId !== undefined) {
    lead.campaignId = payload.campaignId
      ? assertObjectId(payload.campaignId, 'Campaign ID')
      : null;
  }

  for (const field of ['title', 'source', 'estimatedValue', 'lostReason']) {
    if (payload[field] !== undefined) {
      lead[field] = payload[field];
    }
  }

  if (payload.followUpAt !== undefined) {
    lead.followUpAt = payload.followUpAt ? new Date(payload.followUpAt) : null;
  }

  if (payload.status !== undefined && payload.status !== lead.status) {
    lead.status = payload.status;
    if (payload.status === 'Converted') {
      lead.convertedAt = lead.convertedAt || new Date();
    } else if (previousStatus === 'Converted') {
      lead.convertedAt = null;
    }
  }

  if (payload.note && payload.note.trim()) {
    lead.notes.push({
      content: payload.note.trim(),
      authorId: user._id,
      authorName: user.name,
      createdAt: new Date(),
    });
  }

  await lead.save();

  const company = await Company.findById(lead.companyId).select('name').lean();
  const companyName = company?.name || 'target account';
  const nextAssignee = lead.assignedTo ? String(lead.assignedTo) : null;

  if (
    nextAssignee &&
    nextAssignee !== previousAssignee &&
    nextAssignee !== String(user._id)
  ) {
    await createNotification({
      recipientId: lead.assignedTo,
      type: 'LEAD_ASSIGNED',
      title: `Lead Assigned: ${lead.title}`,
      message: `${user.name} assigned "${lead.title}" (${companyName}) to you.`,
      relatedEntityType: 'Lead',
      relatedEntityId: lead._id,
      dedupeKey: `lead-assigned:${lead._id.toString()}:${nextAssignee}:${Date.now()}`,
    });
  }

  if (lead.status !== previousStatus) {
    const managers = await User.find({
      role: { $in: [ROLES.SALES_MANAGER, ROLES.ADMIN] },
      status: 'Active',
    })
      .select('_id')
      .lean();

    const statusRecipients = [
      ...(lead.assignedTo ? [lead.assignedTo] : []),
      ...managers.map((m) => m._id),
    ].filter((id) => String(id) !== String(user._id));

    await notifyRecipients(statusRecipients, {
      type: 'LEAD_STATUS_CHANGED',
      title: `Lead Stage Updated: ${lead.status}`,
      message: `"${lead.title}" (${companyName}) moved from ${previousStatus} to ${lead.status}.`,
      relatedEntityType: 'Lead',
      relatedEntityId: lead._id,
      dedupeKey: `lead-status:${lead._id.toString()}:${lead.status}:${lead.updatedAt.getTime()}`,
    });

    if (lead.status === 'Converted') {
      await evaluateCampaignTargetsForCompany(lead.companyId, lead.campaignId);
    }
  }

  return getLeadById(user, lead._id.toString());
}

export async function addLeadNote(user, leadId, content) {
  return updateLead(user, leadId, { note: content });
}

export async function deleteLead(leadId) {
  const objId = assertObjectId(leadId, 'Lead ID');
  const lead = await Lead.findByIdAndDelete(objId);
  if (!lead) {
    throw new AppError('Lead not found.', 404, 'NOT_FOUND');
  }
  return { id: objId.toString(), deleted: true };
}

export async function bulkUpdateLeads(user, { ids, status, assignedTo }) {
  if (user.role === ROLES.SALES_REP && assignedTo !== undefined) {
    throw new AppError(
      'Sales Representatives cannot reassign leads.',
      403,
      'FORBIDDEN'
    );
  }

  const objIds = ids.map((id) => assertObjectId(id, 'Lead ID'));
  const leads = await Lead.find({ _id: { $in: objIds } });
  if (leads.length !== objIds.length) {
    throw new AppError('One or more selected leads were not found.', 404, 'NOT_FOUND');
  }

  if (user.role === ROLES.SALES_REP) {
    const unauthorized = leads.some(
      (l) => String(l.assignedTo) !== String(user._id)
    );
    if (unauthorized) {
      throw new AppError(
        'You can only bulk-update leads assigned to you.',
        403,
        'FORBIDDEN'
      );
    }
  }

  let updatedCount = 0;
  for (const lead of leads) {
    await updateLead(user, lead._id.toString(), {
      ...(status !== undefined ? { status } : {}),
      ...(assignedTo !== undefined ? { assignedTo } : {}),
    });
    updatedCount += 1;
  }

  return { updatedCount };
}
