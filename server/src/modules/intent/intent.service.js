import { Activity } from '../activities/activity.model.js';
import { Company } from '../companies/company.model.js';
import { User } from '../users/user.model.js';
import { ROLES } from '../../middleware/rbac.middleware.js';
import { notifyRecipients } from '../notifications/notification.service.js';
import {
  classifyIntentScore,
  EVENT_LABELS,
  getIntentScoringPolicy,
  REPEAT_QUALIFYING_EVENTS,
} from './intent.policy.js';

/**
 * Pure deterministic scoring evaluator over a company's chronological activities.
 * Easy to unit-test without database mocks and reproducible at any time.
 */
export function evaluateActivitiesScore(activities = [], policyOverrides = {}) {
  const policy = getIntentScoringPolicy(policyOverrides);

  const sorted = [...activities].sort((a, b) => {
    const tA = new Date(a.occurredAt || a.createdAt || 0).getTime();
    const tB = new Date(b.occurredAt || b.createdAt || 0).getTime();
    if (tA !== tB) return tA - tB;
    return String(a._id || '').localeCompare(String(b._id || ''));
  });

  const seenSessions = new Set();
  let lastEventTimeMs = null;
  let lastRepeatBonusTimeMs = null;
  let rawScore = 0;

  const summaryMap = new Map();
  const contributions = [];

  const addSummary = (eventType, points) => {
    const current = summaryMap.get(eventType) || {
      eventType,
      label: EVENT_LABELS[eventType] || eventType,
      count: 0,
      points: 0,
    };
    current.count += 1;
    current.points += points;
    summaryMap.set(eventType, current);
  };

  for (const act of sorted) {
    const eventTimeMs = new Date(act.occurredAt || act.createdAt || Date.now()).getTime();
    const isNewSession = !seenSessions.has(act.sessionId);
    const hadPriorSessions = seenSessions.size > 0;

    let basePoints;
    let repeatBonus = 0;
    let scoringNote;

    const cooldownSatisfied =
      lastRepeatBonusTimeMs === null ||
      eventTimeMs - lastRepeatBonusTimeMs >= policy.repeatCooldownMs;

    if (act.eventType === 'REPEATED_VISIT') {
      if (cooldownSatisfied) {
        basePoints = policy.weights.REPEATED_VISIT;
        lastRepeatBonusTimeMs = eventTimeMs;
        scoringNote = `Repeated website visit (+${basePoints})`;
      } else {
        basePoints = 0;
        scoringNote = 'Repeated visit within 24h frequency cap (+0)';
      }
      addSummary('REPEATED_VISIT', basePoints);
    } else {
      basePoints = policy.weights[act.eventType] ?? 0;
      const label = EVENT_LABELS[act.eventType] || act.eventType;
      scoringNote = `${label} (+${basePoints})`;
      addSummary(act.eventType, basePoints);

      const gapSatisfied =
        lastEventTimeMs !== null &&
        eventTimeMs - lastEventTimeMs >= policy.repeatGapMs;

      if (
        isNewSession &&
        hadPriorSessions &&
        REPEAT_QUALIFYING_EVENTS.has(act.eventType) &&
        gapSatisfied &&
        cooldownSatisfied
      ) {
        repeatBonus = policy.repeatBonusPoints;
        lastRepeatBonusTimeMs = eventTimeMs;
        scoringNote += ` + Repeated visit session bonus (+${repeatBonus})`;
        addSummary('REPEATED_VISIT', repeatBonus);
      }
    }

    seenSessions.add(act.sessionId);
    lastEventTimeMs = eventTimeMs;

    const totalEventPoints = basePoints + repeatBonus;
    rawScore += totalEventPoints;

    contributions.push({
      activityId: act._id ? String(act._id) : null,
      eventType: act.eventType,
      label: EVENT_LABELS[act.eventType] || act.eventType,
      page: act.page,
      sessionId: act.sessionId,
      occurredAt: act.occurredAt || act.createdAt,
      pointsAwarded: basePoints,
      repeatBonusAwarded: repeatBonus,
      totalPoints: totalEventPoints,
      scoringNote,
      isSimulated: Boolean(act.isSimulated),
    });
  }

  const finalScore = Math.min(policy.maxScore, Math.max(0, rawScore));
  const intentLevel = classifyIntentScore(finalScore);

  return {
    rawScore,
    finalScore,
    cappedAmount: Math.max(0, rawScore - finalScore),
    maxScore: policy.maxScore,
    intentLevel,
    byEventType: Array.from(summaryMap.values()),
    contributions: contributions.reverse(), // newest first for UI display
  };
}

export async function recalculateCompanyIntent(companyId, { notifyOnHighIntent = true } = {}) {
  const company = await Company.findById(companyId);
  if (!company) return null;

  const previousLevel = company.intentLevel;

  const activities = await Activity.find({ companyId: company._id })
    .sort({ occurredAt: 1, _id: 1 })
    .lean();

  const evaluation = evaluateActivitiesScore(activities);

  // Sync per-activity points explanation if any activity changed
  const bulkOps = [];
  for (const item of evaluation.contributions) {
    if (!item.activityId) continue;
    const original = activities.find((a) => String(a._id) === item.activityId);
    if (
      original &&
      (original.pointsAwarded !== item.pointsAwarded ||
        original.repeatBonusAwarded !== item.repeatBonusAwarded ||
        original.scoringNote !== item.scoringNote)
    ) {
      bulkOps.push({
        updateOne: {
          filter: { _id: original._id },
          update: {
            $set: {
              pointsAwarded: item.pointsAwarded,
              repeatBonusAwarded: item.repeatBonusAwarded,
              scoringNote: item.scoringNote,
            },
          },
        },
      });
    }
  }

  if (bulkOps.length) {
    await Activity.bulkWrite(bulkOps);
  }

  company.intentScore = evaluation.finalScore;
  company.intentLevel = evaluation.intentLevel;
  company.intentUpdatedAt = new Date();
  await company.save();

  if (
    notifyOnHighIntent &&
    previousLevel !== 'High' &&
    evaluation.intentLevel === 'High'
  ) {
    const managersAndAdmins = await User.find({
      role: { $in: [ROLES.ADMIN, ROLES.SALES_MANAGER] },
      status: 'Active',
    })
      .select('_id')
      .lean();

    const recipients = [
      ...managersAndAdmins.map((u) => u._id),
      ...(company.assignedTo ? [company.assignedTo] : []),
    ];

    await notifyRecipients(recipients, {
      type: 'HIGH_INTENT_COMPANY',
      title: `High-Intent Account Identified: ${company.name}`,
      message: `${company.name} reached an intent score of ${evaluation.finalScore}/100 (High Intent). Prioritize sales outreach.`,
      relatedEntityType: 'Company',
      relatedEntityId: company._id,
      dedupeKey: `high-intent:${company._id.toString()}`,
    });
  }

  return {
    company: company.toJSON(),
    breakdown: evaluation,
  };
}

export async function getCompanyScoreBreakdown(companyId) {
  const activities = await Activity.find({ companyId })
    .sort({ occurredAt: 1, _id: 1 })
    .lean();

  return evaluateActivitiesScore(activities);
}
