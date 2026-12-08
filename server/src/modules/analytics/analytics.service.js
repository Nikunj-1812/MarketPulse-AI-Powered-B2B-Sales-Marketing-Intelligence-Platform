import { ROLES } from '../../middleware/rbac.middleware.js';
import { Campaign } from '../campaigns/campaign.model.js';
import { computeCampaignsPerformanceMap } from '../campaigns/campaign.service.js';
import { Company } from '../companies/company.model.js';
import { getSalesRepAccessibleCompanyIds } from '../companies/company.policy.js';
import { Contact } from '../contacts/contact.model.js';
import { Lead, LEAD_STATUSES } from '../leads/lead.model.js';
import { Task } from '../tasks/task.model.js';
import { User } from '../users/user.model.js';
import { resolveAnalyticsDateWindow } from './analytics.validation.js';

const OPEN_PIPELINE_STAGES = [
  'New',
  'Contacted',
  'Qualified',
  'Proposal',
  'Negotiation',
];

const MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

export async function getDashboardAnalytics(user, query = {}) {
  const dateWindow = resolveAnalyticsDateWindow(query);
  const createdAtRange =
    dateWindow.startDate && dateWindow.endDate
      ? { $gte: dateWindow.startDate, $lte: dateWindow.endDate }
      : null;

  let companyMatch = { isArchived: false };
  let leadMatch = {};
  let taskMatch = {};

  if (user.role === ROLES.SALES_REP) {
    const allowedCompanyIds = await getSalesRepAccessibleCompanyIds(user._id);
    companyMatch = { isArchived: false, _id: { $in: allowedCompanyIds } };
    leadMatch = { assignedTo: user._id };
    taskMatch = { $or: [{ assignedTo: user._id }, { createdBy: user._id }] };
  }

  const scopedCompanyIds = await Company.find(companyMatch).distinct('_id');
  const contactMatch = {
    companyId: { $in: scopedCompanyIds },
    ...(createdAtRange ? { createdAt: createdAtRange } : {}),
  };

  const rangedCompanyMatch = createdAtRange
    ? { ...companyMatch, createdAt: createdAtRange }
    : companyMatch;

  const rangedLeadMatch = createdAtRange
    ? { ...leadMatch, createdAt: createdAtRange }
    : leadMatch;

  const rangedCampaignMatch = createdAtRange
    ? {
        isArchived: false,
        startDate: { $lte: dateWindow.endDate },
        endDate: { $gte: dateWindow.startDate },
      }
    : { isArchived: false };

  const now = new Date();
  const sixMonthsAgo = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5, 1)
  );

  const monthlyMatch = {
    ...leadMatch,
    createdAt: createdAtRange || { $gte: sixMonthsAgo },
  };

  const [
    companyStatsAgg,
    companiesByIndustryAgg,
    highIntentCompanies,
    totalContacts,
    leadsByStatusAgg,
    monthlyLeadsAgg,
    salesRepAgg,
    salesRepsList,
    campaignsList,
    overdueTasksCount,
    pendingTasksCount,
  ] = await Promise.all([
    Company.aggregate([
      { $match: rangedCompanyMatch },
      {
        $group: {
          _id: null,
          totalCompanies: { $sum: 1 },
          highIntentAccounts: {
            $sum: { $cond: [{ $gte: ['$intentScore', 70] }, 1, 0] },
          },
        },
      },
    ]),

    Company.aggregate([
      { $match: rangedCompanyMatch },
      {
        $group: {
          _id: '$industry',
          count: { $sum: 1 },
          avgIntentScore: { $avg: '$intentScore' },
        },
      },
      { $sort: { count: -1, _id: 1 } },
    ]),

    Company.find(rangedCompanyMatch)
      .select(
        '_id name industry location size status intentScore intentLevel annualRevenue'
      )
      .sort({ intentScore: -1, annualRevenue: -1 })
      .limit(8)
      .lean(),

    Contact.countDocuments(contactMatch),

    Lead.aggregate([
      { $match: rangedLeadMatch },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          totalValue: { $sum: '$estimatedValue' },
        },
      },
    ]),

    Lead.aggregate([
      { $match: monthlyMatch },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
          },
          created: { $sum: 1 },
          converted: {
            $sum: { $cond: [{ $eq: ['$status', 'Converted'] }, 1, 0] },
          },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]),

    Lead.aggregate([
      {
        $match: {
          ...rangedLeadMatch,
          assignedTo: { $ne: null },
        },
      },
      {
        $group: {
          _id: '$assignedTo',
          totalLeads: { $sum: 1 },
          convertedLeads: {
            $sum: { $cond: [{ $eq: ['$status', 'Converted'] }, 1, 0] },
          },
          openLeads: {
            $sum: {
              $cond: [{ $in: ['$status', OPEN_PIPELINE_STAGES] }, 1, 0],
            },
          },
          pipelineValue: {
            $sum: {
              $cond: [
                { $in: ['$status', OPEN_PIPELINE_STAGES] },
                '$estimatedValue',
                0,
              ],
            },
          },
          wonValue: {
            $sum: {
              $cond: [{ $eq: ['$status', 'Converted'] }, '$estimatedValue', 0],
            },
          },
        },
      },
    ]),

    User.find(
      user.role === ROLES.SALES_REP
        ? { _id: user._id }
        : { role: ROLES.SALES_REP, status: 'Active' }
    )
      .select('_id name email')
      .lean(),

    Campaign.find(rangedCampaignMatch).sort({ createdAt: -1 }).limit(12).lean(),

    Task.countDocuments({
      ...taskMatch,
      status: { $ne: 'Completed' },
      dueAt: { $lt: now },
    }),

    Task.countDocuments({
      ...taskMatch,
      status: { $ne: 'Completed' },
      dueAt: { $gte: now },
    }),
  ]);

  const companySummary = companyStatsAgg[0] || {
    totalCompanies: 0,
    highIntentAccounts: 0,
  };

  const statusLookup = new Map(leadsByStatusAgg.map((row) => [row._id, row]));

  let totalLeads = 0;
  let convertedLeads = 0;
  let revenuePipeline = 0;
  let convertedRevenue = 0;

  const leadsByStatus = LEAD_STATUSES.map((stage) => {
    const entry = statusLookup.get(stage) || { count: 0, totalValue: 0 };
    totalLeads += entry.count;
    if (stage === 'Converted') {
      convertedLeads += entry.count;
      convertedRevenue += entry.totalValue;
    }
    if (OPEN_PIPELINE_STAGES.includes(stage)) {
      revenuePipeline += entry.totalValue;
    }
    return {
      status: stage,
      count: entry.count,
      value: entry.totalValue,
    };
  });

  const conversionRate =
    totalLeads > 0 ? Number(((convertedLeads / totalLeads) * 100).toFixed(1)) : 0;

  const companiesByIndustry = companiesByIndustryAgg.map((row) => ({
    industry: row._id || 'Uncategorized',
    count: row.count,
    avgIntentScore: Math.round(row.avgIntentScore || 0),
  }));

  const monthMap = new Map(
    monthlyLeadsAgg.map((row) => [
      `${row._id.year}-${String(row._id.month).padStart(2, '0')}`,
      row,
    ])
  );

  const monthlyLeadGeneration = [];
  if (dateWindow.range === 'all') {
    for (let i = 5; i >= 0; i -= 1) {
      const d = new Date(
        Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1)
      );
      const y = d.getUTCFullYear();
      const m = d.getUTCMonth() + 1;
      const key = `${y}-${String(m).padStart(2, '0')}`;
      const found = monthMap.get(key);
      monthlyLeadGeneration.push({
        monthKey: key,
        month: `${MONTH_NAMES[m - 1]} ${String(y).slice(-2)}`,
        created: found?.created || 0,
        converted: found?.converted || 0,
      });
    }
  } else {
    for (const row of monthlyLeadsAgg) {
      const y = row._id.year;
      const m = row._id.month;
      monthlyLeadGeneration.push({
        monthKey: `${y}-${String(m).padStart(2, '0')}`,
        month: `${MONTH_NAMES[m - 1]} ${String(y).slice(-2)}`,
        created: row.created,
        converted: row.converted,
      });
    }
  }

  // Batched campaign performance lookup eliminates N+1 queries
  const activeCampaignsCount = campaignsList.filter(
    (c) => c.status === 'Active'
  ).length;
  const topCampaigns = campaignsList.slice(0, 8);
  const perfMap = await computeCampaignsPerformanceMap(topCampaigns);

  const campaignPerformance = topCampaigns.map((camp) => ({
    campaignId: camp._id,
    name: camp.name,
    status: camp.status,
    ...perfMap.get(String(camp._id)),
  }));

  const repAggMap = new Map(salesRepAgg.map((row) => [String(row._id), row]));

  const salesRepPerformance = salesRepsList.map((rep) => {
    const stats = repAggMap.get(String(rep._id)) || {
      totalLeads: 0,
      openLeads: 0,
      convertedLeads: 0,
      pipelineValue: 0,
      wonValue: 0,
    };
    const repConvRate =
      stats.totalLeads > 0
        ? Number(((stats.convertedLeads / stats.totalLeads) * 100).toFixed(1))
        : 0;
    return {
      repId: rep._id,
      name: rep.name,
      totalLeads: stats.totalLeads,
      openLeads: stats.openLeads,
      convertedLeads: stats.convertedLeads,
      conversionRate: repConvRate,
      pipelineValue: stats.pipelineValue,
      wonValue: stats.wonValue,
    };
  });

  return {
    scope: user.role,
    dateRange: {
      range: dateWindow.range,
      startDate: dateWindow.startDate
        ? dateWindow.startDate.toISOString()
        : null,
      endDate: dateWindow.endDate ? dateWindow.endDate.toISOString() : null,
    },
    generatedAt: new Date().toISOString(),
    kpis: {
      totalCompanies: companySummary.totalCompanies,
      totalContacts,
      totalLeads,
      highIntentAccounts: companySummary.highIntentAccounts,
      activeCampaigns: activeCampaignsCount,
      convertedLeads,
      conversionRate,
      revenuePipeline,
      convertedRevenue,
      overdueTasksCount,
      pendingTasksCount,
    },
    charts: {
      leadsByStatus,
      companiesByIndustry,
      monthlyLeadGeneration,
      campaignPerformance,
      highIntentCompanies,
      salesRepPerformance,
    },
  };
}
