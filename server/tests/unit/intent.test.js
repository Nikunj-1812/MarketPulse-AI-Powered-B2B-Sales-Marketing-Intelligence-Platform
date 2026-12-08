import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { classifyIntentScore } from '../../src/modules/intent/intent.policy.js';
import { evaluateActivitiesScore } from '../../src/modules/intent/intent.service.js';

describe('Intent Scoring Engine — Unit Tests', () => {
  it('classifies exact boundary scores 0, 39, 40, 69, 70, 100 accurately', () => {
    assert.equal(classifyIntentScore(0), 'Low');
    assert.equal(classifyIntentScore(39), 'Low');
    assert.equal(classifyIntentScore(40), 'Medium');
    assert.equal(classifyIntentScore(69), 'Medium');
    assert.equal(classifyIntentScore(70), 'High');
    assert.equal(classifyIntentScore(100), 'High');
    assert.equal(classifyIntentScore(145), 'High');
  });

  it('awards exact source-defined base points for each activity type', () => {
    const t0 = new Date('2026-12-01T10:00:00Z');
    const events = [
      { _id: '1', sessionId: 's1', eventType: 'HOMEPAGE_VISIT', page: '/', occurredAt: t0 },
      { _id: '2', sessionId: 's1', eventType: 'PRODUCT_PAGE_VISIT', page: '/product', occurredAt: t0 },
      { _id: '3', sessionId: 's1', eventType: 'PRICING_PAGE_VISIT', page: '/pricing', occurredAt: t0 },
      { _id: '4', sessionId: 's1', eventType: 'BROCHURE_DOWNLOAD', page: '/brochure', occurredAt: t0 },
      { _id: '5', sessionId: 's1', eventType: 'CONTACT_FORM_SUBMISSION', page: '/contact', occurredAt: t0 },
    ];

    const result = evaluateActivitiesScore(events);
    // 5 + 10 + 20 + 15 + 30 = 80 -> High Intent (matches exact PDF example!)
    assert.equal(result.rawScore, 80);
    assert.equal(result.finalScore, 80);
    assert.equal(result.intentLevel, 'High');
  });

  it('awards +10 repeat-visit bonus after >=30m gap and enforces 24h cooldown cap', () => {
    const events = [
      {
        _id: '1',
        sessionId: 's1',
        eventType: 'HOMEPAGE_VISIT',
        page: '/',
        occurredAt: new Date('2026-12-01T09:00:00Z'),
      },
      // New session only 10 minutes later -> NO repeat bonus (< 30m gap)
      {
        _id: '2',
        sessionId: 's2',
        eventType: 'PRODUCT_PAGE_VISIT',
        page: '/product',
        occurredAt: new Date('2026-12-01T09:10:00Z'),
      },
      // New session 2 hours later -> YES +10 repeat bonus!
      {
        _id: '3',
        sessionId: 's3',
        eventType: 'PRICING_PAGE_VISIT',
        page: '/pricing',
        occurredAt: new Date('2026-12-01T11:30:00Z'),
      },
      // Another session 3 hours later (within 24h cooldown) -> NO second repeat bonus
      {
        _id: '4',
        sessionId: 's4',
        eventType: 'HOMEPAGE_VISIT',
        page: '/',
        occurredAt: new Date('2026-12-01T14:30:00Z'),
      },
      // Another session 26 hours after s3 -> YES second +10 repeat bonus!
      {
        _id: '5',
        sessionId: 's5',
        eventType: 'HOMEPAGE_VISIT',
        page: '/',
        occurredAt: new Date('2026-12-02T14:00:00Z'),
      },
    ];

    const result = evaluateActivitiesScore(events, {
      repeatGapMinutes: 30,
      repeatCooldownHours: 24,
    });
    // Base: 5 + 10 + 20 + 5 + 5 = 45; Repeat bonuses: 10 (s3) + 10 (s5) = 20 -> Total 65 (Medium)
    assert.equal(result.finalScore, 65);
    assert.equal(result.intentLevel, 'Medium');
  });

  it('clamps cumulative score to a maximum of 100', () => {
    const base = new Date('2026-12-01T10:00:00Z').getTime();
    const events = Array.from({ length: 6 }, (_, idx) => ({
      _id: String(idx + 1),
      sessionId: 's1',
      eventType: 'CONTACT_FORM_SUBMISSION', // 6 * 30 = 180 raw points
      page: '/contact',
      occurredAt: new Date(base + idx * 1000),
    }));

    const result = evaluateActivitiesScore(events);
    assert.equal(result.rawScore, 180);
    assert.equal(result.finalScore, 100);
    assert.equal(result.cappedAmount, 80);
    assert.equal(result.intentLevel, 'High');
  });
});
