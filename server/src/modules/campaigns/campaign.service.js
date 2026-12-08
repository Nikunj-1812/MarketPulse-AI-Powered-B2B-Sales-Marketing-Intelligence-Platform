import crypto from 'node:crypto';
import { AppError } from '../../shared/errors/AppError.js';
import { assertObjectId } from '../../shared/utils/objectId.js';
import {
  buildPaginationMeta,
  escapeRegex,
  parsePagination,
} from '../../shared/utils/pagination.js';
import { Activity } from '../activities/activity.model.js';
import { recordActivity } from '../activities/activity.service.js';
import { Company } from '../companies/company.model.js';
import { Contact } from '../contacts/contact.model.js';
import { Lead } from '../leads/lead.model.js';
import { evaluateCampaignTargetsForCompany } from '../leads/lead.service.js';
import { Campaign } from './campaign.model.js';
import { CampaignAccount } from './campaignAccount.model.js';

export function buildAudienceCompanyQuery(criteria = {}) {
  const filter = { isArchived: false };

  if (criteria.targetIndustry && criteria.targetIndustry.trim()) {
    filter.industry = {
      $regex: escapeRegex(criteria.targetIndustry.trim()),
      $options: 'i',
    };
  }

  if (criteria.targetLocation && criteria.targetLocation.trim()) {
    filter.location = {
      $regex: escapeRegex(criteria.targetLocation.trim()),
      $options: 'i',
    };
  }

  if (
    criteria.minimumIntentScore !== undefined &&
    Number(criteria.minimumIntentScore) > 0
  ) {
    filter.intentScore = { $gte: Number(criteria.minimumIntentScore) };
  }

  if (Array.isArray(criteria.targetSizes) && criteria.targetSizes.length > 0) {
    filter.size = { $in: criteria.targetSizes };
  }

  return filter;
}

export async function previewMatchingCompanies(criteria = {}) {
  const filter = buildAudienceCompanyQuery(criteria);
  const companies = await Company.find(filter)
    .select('_id name industry location size status intentScore intentLevel annualRevenue')
    .sort({ intentScore: -1, annualRevenue: -1 })
    .limit(100)
    .lean();

  const companyIds = companies.map((c) => c._id);
  const contactsCount = companyIds.length
    ? await Contact.countDocuments({ companyId: { $in: companyIds } })
    : 0;

  return {
    matchingCompaniesCount: companies.length,
    estimatedContactsCount: contactsCount,
    companies,
  };
}

export async function computeCampaignsPerformanceMap(campaigns = []) {
  const resultMap = new Map();
  if (!campaigns.length) return resultMap;

  const campaignIds = campaigns.map((c) => c._id);
  const memberships = await CampaignAccount.find({
    campaignId: { $in: campaignIds },
  }).lean();

  const membersByCampaign = new Map();
  const allCompanyIds = new Set();
  for (const m of memberships) {
    const cKey = String(m.campaignId);
    if (!membersByCampaign.has(cKey)) membersByCampaign.set(cKey, []);
    membersByCampaign.get(cKey).push(m);
    if (m.companyId) allCompanyIds.add(String(m.companyId));
  }

  const companyObjIds = Array.from(allCompanyIds).map((id) =>
    assertObjectId(id, 'Company ID')
  );

  const [contactCounts, activityEnquiries, campaignLeads, companyConvertedLeads] =
    await Promise.all([
      companyObjIds.length
        ? Contact.aggregate([
            { $match: { companyId: { $in: companyObjIds } } },
            { $group: { _id: '$companyId', count: { $sum: 1 } } },
          ])
        : [],
      companyObjIds.length
        ? Activity.find({
            companyId: { $in: companyObjIds },
            eventType: 'CONTACT_FORM_SUBMISSION',
          })
            .select('companyId occurredAt')
            .lean()
        : [],
      Lead.find({ campaignId: { $in: campaignIds } })
        .select('campaignId companyId status source')
        .lean(),
      companyObjIds.length
        ? Lead.find({
            companyId: { $in: companyObjIds },
            status: 'Converted',
          })
            .select('_id companyId campaignId')
            .lean()
        : [],
    ]);

  const contactsPerCompany = new Map(
    contactCounts.map((row) => [String(row._id), row.count])
  );

  for (const campaign of campaigns) {
    const cKey = String(campaign._id);
    const campMembers = membersByCampaign.get(cKey) || [];
    const targetCompanySet = new Set(
      campMembers.map((m) => String(m.companyId))
    );

    if (targetCompanySet.size === 0) {
      resultMap.set(cKey, {
        targetedCompanies: 0,
        targetedContacts: 0,
        enquiries: 0,
        convertedLeads: 0,
        conversionRate: 0,
        simulatedTouchesTotal: 0,
      });
      continue;
    }

    let targetedContacts = 0;
    for (const compId of targetCompanySet) {
      targetedContacts += contactsPerCompany.get(compId) || 0;
    }

    const startBoundary = campaign.startDate
      ? new Date(campaign.startDate).getTime()
      : 0;

    const actEnquiryCount = activityEnquiries.filter(
      (a) =>
        targetCompanySet.has(String(a.companyId)) &&
        new Date(a.occurredAt).getTime() >= startBoundary
    ).length;

    const leadEnquiryCount = campaignLeads.filter(
      (l) =>
        String(l.campaignId) === cKey &&
        (l.source === 'Website Enquiry' || l.source === 'Campaign')
    ).length;

    const convertedIds = new Set();
    for (const l of campaignLeads) {
      if (String(l.campaignId) === cKey && l.status === 'Converted') {
        convertedIds.add(String(l._id));
      }
    }
    for (const l of companyConvertedLeads) {
      if (targetCompanySet.has(String(l.companyId))) {
        convertedIds.add(String(l._id));
      }
    }

    const targetedCompanies = targetCompanySet.size;
    const convertedLeads = convertedIds.size;
    const conversionRate =
      targetedCompanies > 0
        ? Number(((convertedLeads / targetedCompanies) * 100).toFixed(1))
        : 0;
    const simulatedTouchesTotal = campMembers.reduce(
      (acc, m) => acc + (m.simulatedTouches || 0),
      0
    );

    resultMap.set(cKey, {
      targetedCompanies,
      targetedContacts,
      enquiries: Math.max(actEnquiryCount, leadEnquiryCount),
      convertedLeads,
      conversionRate,
      simulatedTouchesTotal,
    });
  }

  return resultMap;
}

export async function computeCampaignPerformance(campaign) {
  const map = await computeCampaignsPerformanceMap([campaign]);
  return (
    map.get(String(campaign._id)) || {
      targetedCompanies: 0,
      targetedContacts: 0,
      enquiries: 0,
      convertedLeads: 0,
      conversionRate: 0,
      simulatedTouchesTotal: 0,
    }
  );
}

async function syncCampaignMembershipFromCriteria(campaign, actorId) {
  const filter = buildAudienceCompanyQuery(campaign);
  const matchingCompanies = await Company.find(filter)
    .select('_id intentScore')
    .lean();

  if (!matchingCompanies.length) return 0;

  const ops = matchingCompanies.map((comp) => ({
    updateOne: {
      filter: { campaignId: campaign._id, companyId: comp._id },
      update: {
        $setOnInsert: {
          campaignId: campaign._id,
          companyId: comp._id,
          addedBy: actorId,
          selectionMode: 'Criteria Match',
          intentScoreAtEntry: comp.intentScore || 0,
          simulatedTouches: 0,
        },
      },
      upsert: true,
    },
  }));

  const res = await CampaignAccount.bulkWrite(ops);
  return res.upsertedCount || 0;
}

const CAMPAIGN_SORT_ALLOWLIST = new Set([
  'createdAt',
  'name',
  'startDate',
  'endDate',
  'status',
  'minimumIntentScore',
]);

export async function listCampaigns(query = {}) {
  const { page, limit, skip } = parsePagination(query, 10, 100);
  const filter = { isArchived: false };

  if (query.status) {
    filter.status = String(query.status);
  }

  if (query.search) {
    const safe = escapeRegex(query.search.trim());
    filter.$or = [
      { name: { $regex: safe, $options: 'i' } },
      { description: { $regex: safe, $options: 'i' } },
      { targetIndustry: { $regex: safe, $options: 'i' } },
      { targetLocation: { $regex: safe, $options: 'i' } },
    ];
  }

  const sortBy = CAMPAIGN_SORT_ALLOWLIST.has(query.sortBy)
    ? query.sortBy
    : 'createdAt';
  const sortOrder = query.sortOrder === 'asc' ? 1 : -1;

  const [campaigns, total] = await Promise.all([
    Campaign.find(filter)
      .populate('createdBy', 'name email role')
      .sort({ [sortBy]: sortOrder })
      .skip(skip)
      .limit(limit)
      .lean(),
    Campaign.countDocuments(filter),
  ]);

  const perfMap = await computeCampaignsPerformanceMap(campaigns);
  const enriched = campaigns.map((c) => ({
    ...c,
    analytics: perfMap.get(String(c._id)),
  }));

  return {
    items: enriched,
    pagination: buildPaginationMeta(total, page, limit),
  };
}

export async function createCampaign(user, payload) {
  const campaign = await Campaign.create({
    name: payload.name,
    description: payload.description,
    targetIndustry: payload.targetIndustry || '',
    targetLocation: payload.targetLocation || '',
    minimumIntentScore: payload.minimumIntentScore ?? 0,
    targetSizes: payload.targetSizes || [],
    targetConversions: payload.targetConversions ?? 3,
    startDate: new Date(payload.startDate),
    endDate: new Date(payload.endDate),
    status: payload.status || 'Draft',
    createdBy: user._id,
  });

  if (Array.isArray(payload.companyIds) && payload.companyIds.length > 0) {
    await addCompaniesToCampaign(user, campaign._id.toString(), payload.companyIds, 'Manual');
  } else {
    await syncCampaignMembershipFromCriteria(campaign, user._id);
  }

  // Evaluate immediately in case existing converted leads already satisfy target
  await evaluateCampaignTargetsForCompany(null, campaign._id);

  return getCampaignDetails(campaign._id.toString());
}

export async function getCampaignDetails(campaignId) {
  const objId = assertObjectId(campaignId, 'Campaign ID');
  const campaign = await Campaign.findOne({ _id: objId, isArchived: false })
    .populate('createdBy', 'name email role')
    .lean();

  if (!campaign) {
    throw new AppError('Campaign not found.', 404, 'NOT_FOUND');
  }

  const memberships = await CampaignAccount.find({ campaignId: campaign._id })
    .populate({
      path: 'companyId',
      select:
        'name website industry location size status intentScore intentLevel annualRevenue isArchived',
    })
    .populate('addedBy', 'name role')
    .sort({ createdAt: -1 })
    .lean();

  const validMemberships = memberships.filter((m) => m.companyId && !m.companyId.isArchived);
  const companyIds = validMemberships.map((m) => m.companyId._id);

  const [contactCountsByCompany, leadStatsByCompany, analytics] = await Promise.all([
    companyIds.length
      ? Contact.aggregate([
          { $match: { companyId: { $in: companyIds } } },
          { $group: { _id: '$companyId', count: { $sum: 1 } } },
        ])
      : [],
    companyIds.length
      ? Lead.aggregate([
          { $match: { companyId: { $in: companyIds } } },
          {
            $group: {
              _id: '$companyId',
              totalLeads: { $sum: 1 },
              convertedLeads: {
                $sum: { $cond: [{ $eq: ['$status', 'Converted'] }, 1, 0] },
              },
            },
          },
        ])
      : [],
    computeCampaignPerformance(campaign),
  ]);

  const contactMap = new Map(
    contactCountsByCompany.map((row) => [String(row._id), row.count])
  );
  const leadMap = new Map(
    leadStatsByCompany.map((row) => [String(row._id), row])
  );

  const targetAccounts = validMemberships.map((m) => {
    const cId = String(m.companyId._id);
    const lStats = leadMap.get(cId) || { totalLeads: 0, convertedLeads: 0 };
    return {
      membershipId: m._id,
      selectionMode: m.selectionMode,
      intentScoreAtEntry: m.intentScoreAtEntry,
      simulatedTouches: m.simulatedTouches || 0,
      addedAt: m.createdAt,
      addedBy: m.addedBy,
      contactsCount: contactMap.get(cId) || 0,
      totalLeads: lStats.totalLeads,
      convertedLeads: lStats.convertedLeads,
      company: m.companyId,
    };
  });

  return {
    campaign,
    analytics,
    targetAccounts,
  };
}

export async function updateCampaign(user, campaignId, payload) {
  const objId = assertObjectId(campaignId, 'Campaign ID');
  const campaign = await Campaign.findOne({ _id: objId, isArchived: false });

  if (!campaign) {
    throw new AppError('Campaign not found.', 404, 'NOT_FOUND');
  }

  for (const field of [
    'name',
    'description',
    'targetIndustry',
    'targetLocation',
    'minimumIntentScore',
    'targetSizes',
    'targetConversions',
    'status',
  ]) {
    if (payload[field] !== undefined) {
      campaign[field] = payload[field];
    }
  }

  if (payload.startDate !== undefined) {
    campaign.startDate = new Date(payload.startDate);
  }
  if (payload.endDate !== undefined) {
    campaign.endDate = new Date(payload.endDate);
  }

  if (campaign.endDate.getTime() < campaign.startDate.getTime()) {
    throw new AppError(
      'End date must be on or after start date.',
      400,
      'VALIDATION_ERROR'
    );
  }

  await campaign.save();

  if (payload.resyncAudience) {
    await syncCampaignMembershipFromCriteria(campaign, user._id);
  }

  await evaluateCampaignTargetsForCompany(null, campaign._id);

  return getCampaignDetails(campaign._id.toString());
}

export async function addCompaniesToCampaign(
  user,
  campaignId,
  companyIds = [],
  selectionMode = 'Manual'
) {
  const campObjId = assertObjectId(campaignId, 'Campaign ID');
  const campaign = await Campaign.findOne({ _id: campObjId, isArchived: false });
  if (!campaign) {
    throw new AppError('Campaign not found.', 404, 'NOT_FOUND');
  }

  const validIds = companyIds.map((id) => assertObjectId(id, 'Company ID'));
  const companies = await Company.find({
    _id: { $in: validIds },
    isArchived: false,
  })
    .select('_id intentScore')
    .lean();

  if (!companies.length) {
    throw new AppError('No active companies matched the provided IDs.', 404, 'COMPANY_NOT_FOUND');
  }

  const ops = companies.map((comp) => ({
    updateOne: {
      filter: { campaignId: campaign._id, companyId: comp._id },
      update: {
        $setOnInsert: {
          campaignId: campaign._id,
          companyId: comp._id,
          addedBy: user._id,
          selectionMode,
          intentScoreAtEntry: comp.intentScore || 0,
          simulatedTouches: 0,
        },
      },
      upsert: true,
    },
  }));

  await CampaignAccount.bulkWrite(ops);
  await evaluateCampaignTargetsForCompany(null, campaign._id);
  return getCampaignDetails(campaign._id.toString());
}

export async function syncAudienceNow(user, campaignId) {
  const campObjId = assertObjectId(campaignId, 'Campaign ID');
  const campaign = await Campaign.findOne({ _id: campObjId, isArchived: false });
  if (!campaign) {
    throw new AppError('Campaign not found.', 404, 'NOT_FOUND');
  }

  const addedCount = await syncCampaignMembershipFromCriteria(campaign, user._id);
  const details = await getCampaignDetails(campaign._id.toString());
  return { ...details, newlyAddedCount: addedCount };
}

export async function removeCompanyFromCampaign(campaignId, companyId) {
  const campObjId = assertObjectId(campaignId, 'Campaign ID');
  const compObjId = assertObjectId(companyId, 'Company ID');

  const deleted = await CampaignAccount.findOneAndDelete({
    campaignId: campObjId,
    companyId: compObjId,
  });

  if (!deleted) {
    throw new AppError(
      'Company is not currently targeted in this campaign.',
      404,
      'NOT_FOUND'
    );
  }

  return getCampaignDetails(campaignId);
}

export async function simulateCampaignEngagement(user, campaignId, { companyId, action }) {
  const campObjId = assertObjectId(campaignId, 'Campaign ID');
  const compObjId = assertObjectId(companyId, 'Company ID');

  const membership = await CampaignAccount.findOne({
    campaignId: campObjId,
    companyId: compObjId,
  });
  if (!membership) {
    throw new AppError(
      'Company must belong to this campaign before simulating campaign engagement.',
      400,
      'NOT_CAMPAIGN_MEMBER'
    );
  }

  const pageByAction = {
    PRICING_PAGE_VISIT: '/pricing',
    BROCHURE_DOWNLOAD: '/brochure',
    CONTACT_FORM_SUBMISSION: '/contact',
  };

  await recordActivity(
    {
      companyId: compObjId.toString(),
      visitorId: `sim-campaign-${campObjId.toString().slice(-6)}`,
      sessionId: `sim-sess-${crypto.randomBytes(4).toString('hex')}`,
      eventType: action,
      page: pageByAction[action] || '/pricing',
      idempotencyKey: `sim-camp-${campObjId}-${compObjId}-${Date.now()}-${crypto.randomUUID()}`,
      metadata: {
        simulatedCampaignEngagement: true,
        campaignId: campObjId.toString(),
        subject: 'Simulated ABM Campaign Response',
        createLead: action === 'CONTACT_FORM_SUBMISSION',
      },
    },
    user
  );

  membership.simulatedTouches = (membership.simulatedTouches || 0) + 1;
  await membership.save();

  return getCampaignDetails(campaignId);
}

export async function archiveCampaign(campaignId) {
  const objId = assertObjectId(campaignId, 'Campaign ID');
  const campaign = await Campaign.findById(objId);
  if (!campaign) {
    throw new AppError('Campaign not found.', 404, 'NOT_FOUND');
  }

  campaign.isArchived = true;
  campaign.archivedAt = new Date();
  await campaign.save();

  return {
    id: campaign._id.toString(),
    archived: true,
  };
}

export async function bulkArchiveCampaigns(ids = []) {
  const objIds = ids.map((id) => assertObjectId(id, 'Campaign ID'));
  const result = await Campaign.updateMany(
    { _id: { $in: objIds }, isArchived: false },
    { $set: { isArchived: true, archivedAt: new Date() } }
  );
  return {
    archivedCount: result.modifiedCount || 0,
  };
}
