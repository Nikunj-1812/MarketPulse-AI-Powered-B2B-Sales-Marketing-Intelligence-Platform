import { env } from '../../config/env.js';

export const EVENT_WEIGHTS = Object.freeze({
  HOMEPAGE_VISIT: 5,
  PRODUCT_PAGE_VISIT: 10,
  PRICING_PAGE_VISIT: 20,
  BROCHURE_DOWNLOAD: 15,
  CONTACT_FORM_SUBMISSION: 30,
  REPEATED_VISIT: 10,
});

export const EVENT_LABELS = Object.freeze({
  HOMEPAGE_VISIT: 'Homepage Visit',
  PRODUCT_PAGE_VISIT: 'Product Page Visit',
  PRICING_PAGE_VISIT: 'Pricing Page Visit',
  BROCHURE_DOWNLOAD: 'Brochure Download',
  CONTACT_FORM_SUBMISSION: 'Contact Form Submission',
  REPEATED_VISIT: 'Repeated Website Visit',
});

export const REPEAT_QUALIFYING_EVENTS = new Set([
  'HOMEPAGE_VISIT',
  'PRODUCT_PAGE_VISIT',
  'PRICING_PAGE_VISIT',
  'BROCHURE_DOWNLOAD',
  'CONTACT_FORM_SUBMISSION',
]);

export function getIntentScoringPolicy(overrides = {}) {
  return {
    maxScore: 100,
    weights: EVENT_WEIGHTS,
    repeatBonusPoints: EVENT_WEIGHTS.REPEATED_VISIT,
    repeatGapMs:
      (overrides.repeatGapMinutes ?? env.INTENT_REPEAT_GAP_MINUTES) * 60 * 1000,
    repeatCooldownMs:
      (overrides.repeatCooldownHours ?? env.INTENT_REPEAT_COOLDOWN_HOURS) *
      60 *
      60 *
      1000,
  };
}

export function classifyIntentScore(score) {
  const normalized = Math.min(100, Math.max(0, Number(score) || 0));
  if (normalized >= 70) return 'High';
  if (normalized >= 40) return 'Medium';
  return 'Low';
}
