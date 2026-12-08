import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import http from 'node:http';
import {
  sanitizeInputMiddleware,
  stripUnsafeKeys,
} from '../../src/middleware/sanitize.middleware.js';
import { redactSensitiveData } from '../../src/shared/logger/logger.js';
import { buildLimiter } from '../../src/middleware/rateLimiter.js';
import { resolveAnalyticsDateWindow } from '../../src/modules/analytics/analytics.validation.js';
import {
  getAuthCookieOptions,
  getClearCookieOptions,
} from '../../src/config/cookies.js';

describe('Backend Security, Sanitization, Logging & Reliability Unit Tests', () => {
  it('strips NoSQL operator keys ($) and dotted prototype/path keys recursively', () => {
    const payload = {
      name: 'Rajputana Jewels',
      filter: { $gt: 0, industry: 'Jewellery' },
      'user.role': 'Admin',
      nested: [{ $ne: null, status: 'Active' }, 'ok'],
    };

    const cleaned = stripUnsafeKeys(payload);
    assert.deepEqual(cleaned, {
      name: 'Rajputana Jewels',
      filter: { industry: 'Jewellery' },
      nested: [{ status: 'Active' }, 'ok'],
    });
  });

  it('sanitizes req.body and req.query via sanitizeInputMiddleware', () => {
    const req = {
      body: { email: { $ne: '' }, role: 'Admin' },
      query: { $where: '1==1', page: '1', nested: { 'a.b': 'x', safe: 'yes' } },
    };
    let nextCalled = false;
    sanitizeInputMiddleware(req, {}, () => {
      nextCalled = true;
    });

    assert.equal(nextCalled, true);
    assert.deepEqual(req.body, { email: {}, role: 'Admin' });
    assert.deepEqual(req.query, { page: '1', nested: { safe: 'yes' } });
  });

  it('redacts sensitive credentials and headers in structured log payloads', () => {
    const raw = {
      email: 'admin@marketpulse.example.com',
      password: 'SuperSecretPassword!',
      authorization: 'Bearer eyJhbGciOi...',
      nested: {
        token: 'secret-jwt',
        JWT_SECRET: 'dev-secret',
        keep: 'safe-value',
      },
    };

    const redacted = redactSensitiveData(raw);
    assert.equal(redacted.email, 'admin@marketpulse.example.com');
    assert.equal(redacted.password, '[REDACTED]');
    assert.equal(redacted.authorization, '[REDACTED]');
    assert.equal(redacted.nested.token, '[REDACTED]');
    assert.equal(redacted.nested.JWT_SECRET, '[REDACTED]');
    assert.equal(redacted.nested.keep, 'safe-value');
  });

  it('resolves analytics date windows and rejects incomplete or reversed custom ranges', () => {
    assert.deepEqual(resolveAnalyticsDateWindow({ range: 'all' }), {
      range: 'all',
      startDate: null,
      endDate: null,
    });

    const w7 = resolveAnalyticsDateWindow({ range: '7d' });
    assert.equal(w7.range, '7d');
    assert.ok(w7.startDate instanceof Date && w7.endDate instanceof Date);
    const diffDays = (w7.endDate.getTime() - w7.startDate.getTime()) / (24 * 3600 * 1000);
    assert.ok(diffDays >= 6.99 && diffDays <= 7.01);

    const wCustom = resolveAnalyticsDateWindow({
      range: 'custom',
      startDate: '2026-12-01',
      endDate: '2026-12-08',
    });
    assert.equal(wCustom.range, 'custom');
    assert.equal(wCustom.endDate.getUTCHours(), 23);

    assert.throws(
      () => resolveAnalyticsDateWindow({ range: 'custom', startDate: '2026-12-01' }),
      /required for a custom date range/i
    );
    assert.throws(
      () =>
        resolveAnalyticsDateWindow({
          range: 'custom',
          startDate: '2026-12-10',
          endDate: '2026-12-01',
        }),
      /on or after startDate/i
    );
  });

  it('returns structured HTTP 429 RATE_LIMITED payload when limiter threshold is exceeded', async () => {
    const app = express();
    app.use(
      '/limited',
      buildLimiter({
        windowMs: 60_000,
        limit: 2,
        message: 'Too many test requests.',
      }),
      (_req, res) => res.json({ success: true })
    );

    const server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, resolve));
    const { port } = server.address();

    try {
      const r1 = await fetch(`http://127.0.0.1:${port}/limited`);
      const r2 = await fetch(`http://127.0.0.1:${port}/limited`);
      const r3 = await fetch(`http://127.0.0.1:${port}/limited`);
      const body3 = await r3.json();

      assert.equal(r1.status, 200);
      assert.equal(r2.status, 200);
      assert.equal(r3.status, 429);
      assert.equal(body3.success, false);
      assert.equal(body3.error.code, 'RATE_LIMITED');
      assert.equal(body3.error.message, 'Too many test requests.');
    } finally {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  it('configures SameSite=Lax by default and SameSite=None + Secure when cross-site production cookies are enabled', () => {
    const devOpts = getAuthCookieOptions({ nodeEnv: 'development', crossSite: false });
    assert.equal(devOpts.httpOnly, true);
    assert.equal(devOpts.secure, false);
    assert.equal(devOpts.sameSite, 'lax');

    const crossSiteProd = getAuthCookieOptions({ nodeEnv: 'production', crossSite: true });
    assert.equal(crossSiteProd.httpOnly, true);
    assert.equal(crossSiteProd.secure, true);
    assert.equal(crossSiteProd.sameSite, 'none');

    const clearOpts = getClearCookieOptions({ nodeEnv: 'production', crossSite: true });
    assert.equal(clearOpts.secure, true);
    assert.equal(clearOpts.sameSite, 'none');
  });
});
