import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { io as createSocketClient } from 'socket.io-client';

process.env.NODE_ENV = 'test';

const { env } = await import('../../src/config/env.js');
const { createApp } = await import('../../src/app.js');
const { connectDatabase, disconnectDatabase } = await import(
  '../../src/database/connect.js'
);
const { initializeSocketServer } = await import(
  '../../src/sockets/socketServer.js'
);
const { User } = await import('../../src/modules/users/user.model.js');

const TEST_DB_NAME = 'marketpulse_autotest';

let httpServer;
let ioServer;
let baseUrl;
let socketUrl;

async function apiRequest(path, { method = 'GET', token, body, headers = {} } = {}) {
  const reqHeaders = {
    'Content-Type': 'application/json',
    ...headers,
  };
  if (token) {
    reqHeaders.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers: reqHeaders,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const setCookie = res.headers.get('set-cookie') || '';
  const json = await res.json().catch(() => ({}));
  return { status: res.status, json, setCookie };
}

describe('MarketPulse Backend API, RBAC, Intent, Socket.IO & Analytics Integration Suite', () => {
  const tokens = {};
  const users = {};
  let companyA;
  let companyB;
  let contactA;
  let leadA;
  let leadB;
  let campaignA;
  let overdueTask;

  before(async () => {
    await connectDatabase(TEST_DB_NAME);
    assert.equal(mongoose.connection.name, TEST_DB_NAME);
    await mongoose.connection.db.dropDatabase();

    const app = createApp();
    httpServer = http.createServer(app);
    ioServer = initializeSocketServer(httpServer);

    await new Promise((resolve) => httpServer.listen(0, '127.0.0.1', resolve));
    const { port } = httpServer.address();
    socketUrl = `http://127.0.0.1:${port}`;
    baseUrl = `${socketUrl}/api`;
  });

  after(async () => {
    if (mongoose.connection.readyState === 1 && mongoose.connection.name === TEST_DB_NAME) {
      await mongoose.connection.db.dropDatabase();
    }
    if (ioServer) ioServer.close();
    if (httpServer) {
      await new Promise((resolve) => httpServer.close(resolve));
    }
    await disconnectDatabase();
  });

  it('1. Health check reports connected MongoDB database', async () => {
    const { status, json } = await apiRequest('/health');
    assert.equal(status, 200);
    assert.equal(json.status, 'ok');
    assert.equal(json.database.state, 'connected');
  });

  it('2. Registration enters Pending Approval, hashes password, blocks privilege escalation & immediate login', async () => {
    // Invalid password rejected
    const badReg = await apiRequest('/auth/register', {
      method: 'POST',
      body: { name: 'Bad', email: 'bad@example.com', password: '123' },
    });
    assert.equal(badReg.status, 400);

    // Attempted Admin role & Active status escalation must still create Pending Approval Sales Rep without token
    const regRep1 = await apiRequest('/auth/register', {
      method: 'POST',
      body: {
        name: 'Rep One',
        email: 'rep1@test.example.com',
        password: 'Password123',
        companyName: 'Zaveri Jewels',
        jobTitle: 'Senior AE',
        department: 'Enterprise Sales',
        role: 'Admin',
        status: 'Active',
        isAdmin: true,
      },
    });
    assert.equal(regRep1.status, 201);
    assert.equal(regRep1.json.data.pendingApproval, true);
    assert.equal(regRep1.json.data.user.role, 'Sales Representative');
    assert.equal(regRep1.json.data.user.status, 'Pending Approval');
    assert.equal(regRep1.json.data.accessToken, undefined);
    assert.equal(regRep1.json.data.user.passwordHash, undefined);
    assert.equal(regRep1.setCookie, '');

    users.rep1 = regRep1.json.data.user;

    // Login while Pending Approval must be blocked with 403 ACCOUNT_PENDING_APPROVAL
    const pendingLogin = await apiRequest('/auth/login', {
      method: 'POST',
      body: { email: 'rep1@test.example.com', password: 'Password123' },
    });
    assert.equal(pendingLogin.status, 403);
    assert.equal(pendingLogin.json.error.code, 'ACCOUNT_PENDING_APPROVAL');

    // Verify bcrypt hash in DB (not plaintext)
    const rawUser = await User.findById(users.rep1._id).select('+passwordHash').lean();
    assert.notEqual(rawUser.passwordHash, 'Password123');
    assert.match(rawUser.passwordHash, /^\$2[aby]\$/);
  });

  it('3. Admin approval, activation, user management, login validation, and disabled-account enforcement', async () => {
    // Seed an Admin directly via Register + DB activation to bootstrap Admin API tests
    const regAdmin = await apiRequest('/auth/register', {
      method: 'POST',
      body: {
        name: 'Admin User',
        email: 'admin@test.example.com',
        password: 'Password123',
      },
    });
    await User.findByIdAndUpdate(regAdmin.json.data.user._id, {
      role: 'Admin',
      status: 'Active',
      emailVerified: true,
    });

    // Wrong password rejected with 401
    const badLogin = await apiRequest('/auth/login', {
      method: 'POST',
      body: { email: 'admin@test.example.com', password: 'WrongPassword9' },
    });
    assert.equal(badLogin.status, 401);

    // Valid Admin login
    const adminLogin = await apiRequest('/auth/login', {
      method: 'POST',
      body: { email: 'admin@test.example.com', password: 'Password123' },
    });
    assert.equal(adminLogin.status, 200);
    assert.equal(adminLogin.json.data.user.role, 'Admin');
    assert.match(adminLogin.setCookie, /HttpOnly/i);
    tokens.admin = adminLogin.json.data.accessToken;
    users.admin = adminLogin.json.data.user;

    // Admin approves Rep One -> generates one-time activation token
    const approveRep1 = await apiRequest(`/users/${users.rep1._id}/approve`, {
      method: 'POST',
      token: tokens.admin,
      body: { role: 'Sales Representative', department: 'Enterprise Sales' },
    });
    assert.equal(approveRep1.status, 200);
    assert.equal(approveRep1.json.data.user.status, 'Approved – Awaiting Activation');
    const actToken = approveRep1.json.data.manualActivationToken;
    assert.ok(actToken);

    // Activate Rep One and verify token cannot be reused
    const actRes = await apiRequest('/auth/activate', {
      method: 'POST',
      body: { token: actToken },
    });
    assert.equal(actRes.status, 200);
    assert.equal(actRes.json.data.user.status, 'Active');

    const reuseRes = await apiRequest('/auth/activate', {
      method: 'POST',
      body: { token: actToken },
    });
    assert.equal(reuseRes.status, 400);

    // Now Rep One can log in
    const rep1Login = await apiRequest('/auth/login', {
      method: 'POST',
      body: { email: 'rep1@test.example.com', password: 'Password123' },
    });
    assert.equal(rep1Login.status, 200);
    tokens.rep1 = rep1Login.json.data.accessToken;
    users.rep1 = rep1Login.json.data.user;

    // Admin creates Sales Manager, Rep 2, and Marketing Manager via POST /api/users
    const smRes = await apiRequest('/users', {
      method: 'POST',
      token: tokens.admin,
      body: {
        name: 'Sales Manager',
        email: 'sm@test.example.com',
        password: 'Password123',
        role: 'Sales Manager',
      },
    });
    assert.equal(smRes.status, 201);
    users.salesManager = smRes.json.data.user;

    const rep2Res = await apiRequest('/users', {
      method: 'POST',
      token: tokens.admin,
      body: {
        name: 'Rep Two',
        email: 'rep2@test.example.com',
        password: 'Password123',
        role: 'Sales Representative',
      },
    });
    assert.equal(rep2Res.status, 201);
    users.rep2 = rep2Res.json.data.user;

    const mmRes = await apiRequest('/users', {
      method: 'POST',
      token: tokens.admin,
      body: {
        name: 'Marketing Manager',
        email: 'mm@test.example.com',
        password: 'Password123',
        role: 'Marketing Manager',
      },
    });
    assert.equal(mmRes.status, 201);
    users.marketing = mmRes.json.data.user;

    // Login each role
    for (const [key, email] of [
      ['salesManager', 'sm@test.example.com'],
      ['rep2', 'rep2@test.example.com'],
      ['marketing', 'mm@test.example.com'],
    ]) {
      const login = await apiRequest('/auth/login', {
        method: 'POST',
        body: { email, password: 'Password123' },
      });
      assert.equal(login.status, 200);
      tokens[key] = login.json.data.accessToken;
    }

    // Non-admin cannot create users or list users as Marketing Manager
    const forbiddenUserCreate = await apiRequest('/users', {
      method: 'POST',
      token: tokens.salesManager,
      body: {
        name: 'Rogue',
        email: 'rogue@test.example.com',
        password: 'Password123',
        role: 'Admin',
      },
    });
    assert.equal(forbiddenUserCreate.status, 403);

    const mmUsersList = await apiRequest('/users', { token: tokens.marketing });
    assert.equal(mmUsersList.status, 403);
  });

  it('4. Password change revokes old JWTs via tokenVersion', async () => {
    const oldToken = tokens.rep2;
    const changeRes = await apiRequest('/auth/change-password', {
      method: 'POST',
      token: oldToken,
      body: {
        currentPassword: 'Password123',
        newPassword: 'NewPassword456',
      },
    });
    assert.equal(changeRes.status, 200);
    tokens.rep2 = changeRes.json.data.accessToken;

    // Old token must now be rejected with 401
    const oldMe = await apiRequest('/auth/me', { token: oldToken });
    assert.equal(oldMe.status, 401);

    // New token succeeds
    const newMe = await apiRequest('/auth/me', { token: tokens.rep2 });
    assert.equal(newMe.status, 200);
  });

  it('5. Unauthenticated access and invalid ObjectIds are rejected safely', async () => {
    const unauth = await apiRequest('/companies');
    assert.equal(unauth.status, 401);

    const badId = await apiRequest('/companies/not-a-valid-objectid', {
      token: tokens.admin,
    });
    assert.equal(badId.status, 400);
    assert.equal(badId.json.error.code, 'INVALID_OBJECT_ID');
  });

  it('6. Companies CRUD, search, filter, sort, pagination, and Sales Rep isolation', async () => {
    // Sales Rep & Marketing Manager cannot create companies
    const repCreate = await apiRequest('/companies', {
      method: 'POST',
      token: tokens.rep1,
      body: {
        name: 'Blocked Jewels',
        industry: 'Jewellery Retail',
        location: 'Mumbai, India',
        employeeCount: 20,
        annualRevenue: 5000000,
        size: 'Small',
      },
    });
    assert.equal(repCreate.status, 403);

    // Sales Manager creates Company A (assigned to Rep 1) and Company B (assigned to Rep 2)
    const resA = await apiRequest('/companies', {
      method: 'POST',
      token: tokens.salesManager,
      body: {
        name: 'Aurum Royal Jewels',
        website: 'https://aurumroyal.example.com',
        industry: 'Jewellery Manufacturing',
        location: 'Mumbai, India',
        employeeCount: 250,
        annualRevenue: 90000000,
        size: 'Large',
        status: 'Prospect',
        assignedTo: users.rep1._id,
      },
    });
    assert.equal(resA.status, 201);
    companyA = resA.json.data.company;
    assert.ok(companyA.demoVisitorKey);

    const resB = await apiRequest('/companies', {
      method: 'POST',
      token: tokens.salesManager,
      body: {
        name: 'Emerald Wholesale Vault',
        website: 'https://emeraldvault.example.com',
        industry: 'Jewellery Wholesale',
        location: 'Jaipur, India',
        employeeCount: 60,
        annualRevenue: 25000000,
        size: 'Medium',
        status: 'Prospect',
        assignedTo: users.rep2._id,
      },
    });
    assert.equal(resB.status, 201);
    companyB = resB.json.data.company;

    // Search & filter verification
    const searchRes = await apiRequest(
      '/companies?search=Aurum&size=Large&sortBy=annualRevenue&sortOrder=desc&page=1&limit=5',
      { token: tokens.salesManager }
    );
    assert.equal(searchRes.status, 200);
    assert.equal(searchRes.json.data.items.length, 1);
    assert.equal(searchRes.json.data.items[0].name, 'Aurum Royal Jewels');
    assert.equal(searchRes.json.meta.pagination.total, 1);

    // Sales Rep 1 sees ONLY Company A, and gets 403 on Company B details
    const rep1List = await apiRequest('/companies', { token: tokens.rep1 });
    assert.equal(rep1List.json.data.items.length, 1);
    assert.equal(String(rep1List.json.data.items[0]._id), String(companyA._id));

    const rep1ForbiddenDetail = await apiRequest(`/companies/${companyB._id}`, {
      token: tokens.rep1,
    });
    assert.equal(rep1ForbiddenDetail.status, 403);
  });

  it('7. Contacts and Leads workflow, assignment notifications, notes, and RBAC', async () => {
    const cRes = await apiRequest('/contacts', {
      method: 'POST',
      token: tokens.rep1,
      body: {
        firstName: 'Kiran',
        lastName: 'Zaveri',
        email: 'kiran@aurumroyal.example.com',
        phone: '+91 98201 11223',
        designation: 'Managing Director',
        companyId: companyA._id,
      },
    });
    assert.equal(cRes.status, 201);
    contactA = cRes.json.data.contact;

    // Sales Manager creates Lead A assigned to Rep 1 (triggers LEAD_ASSIGNED notification)
    const lResA = await apiRequest('/leads', {
      method: 'POST',
      token: tokens.salesManager,
      body: {
        title: 'Aurum Royal — Full Manufacturing ERP',
        companyId: companyA._id,
        contactId: contactA._id,
        assignedTo: users.rep1._id,
        status: 'Qualified',
        estimatedValue: 1200000,
        note: 'Qualified budget and timeline.',
      },
    });
    assert.equal(lResA.status, 201);
    leadA = lResA.json.data.lead;

    // Sales Manager creates Lead B assigned to Rep 2
    const lResB = await apiRequest('/leads', {
      method: 'POST',
      token: tokens.salesManager,
      body: {
        title: 'Emerald Vault — Wholesale Billing',
        companyId: companyB._id,
        assignedTo: users.rep2._id,
        status: 'Proposal',
        estimatedValue: 500000,
      },
    });
    assert.equal(lResB.status, 201);
    leadB = lResB.json.data.lead;

    // Rep 1 updates Lead A status & adds note; Rep 1 CANNOT touch Lead B (403)
    const repUpdateA = await apiRequest(`/leads/${leadA._id}`, {
      method: 'PUT',
      token: tokens.rep1,
      body: {
        status: 'Negotiation',
        note: 'Sent final contract redlines.',
      },
    });
    assert.equal(repUpdateA.status, 200);
    assert.equal(repUpdateA.json.data.lead.status, 'Negotiation');
    assert.equal(repUpdateA.json.data.lead.notes.length, 2);

    const repForbiddenB = await apiRequest(`/leads/${leadB._id}`, {
      method: 'PUT',
      token: tokens.rep1,
      body: { status: 'Lost' },
    });
    assert.equal(repForbiddenB.status, 403);
  });

  it('8. Public Demo Website tracking, security boundary, idempotency, intent scoring, and Socket.IO high-intent alert', async () => {
    // Public request trying to attach arbitrary companyId without demoVisitorKey is blocked (403)
    const spoofAttempt = await apiRequest('/activities', {
      method: 'POST',
      body: {
        companyId: companyA._id,
        sessionId: 'spoof-sess',
        eventType: 'PRICING_PAGE_VISIT',
        page: '/pricing',
      },
    });
    assert.equal(spoofAttempt.status, 403);

    // Connect Rep 1 via authenticated Socket.IO to verify real-time notification delivery
    const receivedEvents = [];
    const rep1Socket = createSocketClient(socketUrl, {
      auth: { token: tokens.rep1 },
      transports: ['websocket'],
    });
    await new Promise((resolve, reject) => {
      rep1Socket.on('connect', resolve);
      rep1Socket.on('connect_error', reject);
    });
    rep1Socket.on('notification:new', (payload) => receivedEvents.push(payload));

    // Unauthenticated socket connection must be rejected
    const badSocket = createSocketClient(socketUrl, {
      transports: ['websocket'],
    });
    const unauthSocketError = await new Promise((resolve) => {
      badSocket.on('connect_error', (err) => resolve(err.message));
    });
    assert.equal(unauthSocketError, 'UNAUTHENTICATED');
    badSocket.close();

    // Send tracked journey for Company A: Home (+5) -> Product (+10) -> Pricing (+20) -> Brochure (+15) -> Contact (+30) = 80 (High Intent!)
    const journey = [
      { key: 'evt-1', eventType: 'HOMEPAGE_VISIT', page: '/' },
      { key: 'evt-2', eventType: 'PRODUCT_PAGE_VISIT', page: '/product' },
      { key: 'evt-3', eventType: 'PRICING_PAGE_VISIT', page: '/pricing' },
      { key: 'evt-4', eventType: 'BROCHURE_DOWNLOAD', page: '/brochure' },
      {
        key: 'evt-5',
        eventType: 'CONTACT_FORM_SUBMISSION',
        page: '/contact',
        metadata: {
          subject: 'Enterprise Demo Request',
          contactName: 'Kiran Zaveri',
          contactEmail: 'kiran@aurumroyal.example.com',
          createLead: true,
        },
      },
    ];

    let lastRes;
    for (const step of journey) {
      lastRes = await apiRequest('/activities', {
        method: 'POST',
        body: {
          demoVisitorKey: companyA.demoVisitorKey,
          sessionId: 'demo-journey-1',
          eventType: step.eventType,
          page: step.page,
          idempotencyKey: step.key,
          metadata: step.metadata || {},
        },
      });
      assert.equal(lastRes.status, 201);
    }

    assert.equal(lastRes.json.data.company.intentScore, 80);
    assert.equal(lastRes.json.data.company.intentLevel, 'High');
    assert.ok(lastRes.json.data.createdLeadId);

    // Replay evt-3 -> idempotent duplicate: true, score stays 80!
    const replay = await apiRequest('/activities', {
      method: 'POST',
      body: {
        demoVisitorKey: companyA.demoVisitorKey,
        sessionId: 'demo-journey-1',
        eventType: 'PRICING_PAGE_VISIT',
        page: '/pricing',
        idempotencyKey: 'evt-3',
      },
    });
    assert.equal(replay.status, 200);
    assert.equal(replay.json.data.duplicate, true);
    assert.equal(replay.json.data.company.intentScore, 80);

    // Give Socket.IO event loop 150ms to flush real-time packets
    await new Promise((r) => setTimeout(r, 150));
    rep1Socket.close();

    assert.ok(
      receivedEvents.some(
        (e) => e.notification?.type === 'HIGH_INTENT_COMPANY'
      ),
      'Expected Rep 1 socket to receive real-time HIGH_INTENT_COMPANY notification'
    );
  });

  it('9. Marketing Campaign creation, CampaignAccounts membership, target reached alert, and analytics', async () => {
    // Sales Rep cannot create campaigns
    const repCamp = await apiRequest('/campaigns', {
      method: 'POST',
      token: tokens.rep1,
      body: {
        name: 'Forbidden',
        description: 'Forbidden campaign',
        startDate: '2026-12-01',
        endDate: '2026-12-31',
      },
    });
    assert.equal(repCamp.status, 403);

    // Marketing Manager creates campaign targeting Jewellery accounts in India with intent >= 60
    const campRes = await apiRequest('/campaigns', {
      method: 'POST',
      token: tokens.marketing,
      body: {
        name: 'High-Intent Jewellery Manufacturers Campaign',
        description: 'Target Indian jewellery accounts with intent >= 60',
        targetIndustry: 'Jewellery',
        targetLocation: 'India',
        minimumIntentScore: 60,
        targetSizes: ['Medium', 'Large'],
        targetConversions: 1,
        startDate: new Date(Date.now() - 3600 * 1000).toISOString(),
        endDate: new Date(Date.now() + 7 * 86400 * 1000).toISOString(),
        status: 'Active',
      },
    });
    assert.equal(campRes.status, 201);
    campaignA = campRes.json.data.campaign;
    assert.equal(campRes.json.data.analytics.targetedCompanies, 1);
    assert.equal(
      String(campRes.json.data.targetAccounts[0].company._id),
      String(companyA._id)
    );

    // Converting Lead A triggers CAMPAIGN_TARGET_REACHED (goal = 1) for Marketing Manager!
    const convertRes = await apiRequest(`/leads/${leadA._id}`, {
      method: 'PUT',
      token: tokens.rep1,
      body: { status: 'Converted' },
    });
    assert.equal(convertRes.status, 200);

    const updatedCamp = await apiRequest(`/campaigns/${campaignA._id}`, {
      token: tokens.marketing,
    });
    assert.equal(updatedCamp.json.data.analytics.convertedLeads, 1);
    assert.equal(updatedCamp.json.data.analytics.conversionRate, 100);

    const mmNotifs = await apiRequest('/notifications', {
      token: tokens.marketing,
    });
    assert.ok(
      mmNotifs.json.data.items.some((n) => n.type === 'CAMPAIGN_TARGET_REACHED')
    );
  });

  it('10. Tasks overdue derivation, due-soon notifications, and notification isolation', async () => {
    // Create an overdue task (dueAt in the past)
    const pastDate = new Date(Date.now() - 48 * 3600 * 1000).toISOString();
    const overdueRes = await apiRequest('/tasks', {
      method: 'POST',
      token: tokens.salesManager,
      body: {
        title: 'Overdue Proposal Check',
        assignedTo: users.rep1._id,
        companyId: companyA._id,
        dueAt: pastDate,
        priority: 'High',
      },
    });
    assert.equal(overdueRes.status, 201);
    overdueTask = overdueRes.json.data.task;
    assert.equal(overdueTask.status, 'Overdue');
    assert.equal(overdueTask.isOverdue, true);

    // Filter tasks by status=Overdue
    const overdueList = await apiRequest('/tasks?status=Overdue', {
      token: tokens.rep1,
    });
    assert.equal(overdueList.json.data.items.length, 1);

    // Create a task due in 4 hours -> triggers TASK_DUE_SOON notification
    const soonDate = new Date(Date.now() + 4 * 3600 * 1000).toISOString();
    const soonRes = await apiRequest('/tasks', {
      method: 'POST',
      token: tokens.rep1,
      body: {
        title: 'Call MD before 5 PM',
        companyId: companyA._id,
        dueAt: soonDate,
      },
    });
    assert.equal(soonRes.status, 201);

    // Mark overdue task completed -> no longer Overdue
    const completeRes = await apiRequest(`/tasks/${overdueTask._id}/complete`, {
      method: 'PATCH',
      token: tokens.rep1,
    });
    assert.equal(completeRes.status, 200);
    assert.equal(completeRes.json.data.task.status, 'Completed');
    assert.equal(completeRes.json.data.task.isOverdue, false);

    // Rep 1 has notifications; Rep 2 cannot mark Rep 1's notification read (403)
    const rep1Notifs = await apiRequest('/notifications', { token: tokens.rep1 });
    assert.ok(rep1Notifs.json.data.items.length >= 2);
    const targetNotifId = rep1Notifs.json.data.items[0]._id;

    const crossRead = await apiRequest(`/notifications/${targetNotifId}/read`, {
      method: 'PATCH',
      token: tokens.rep2,
    });
    assert.equal(crossRead.status, 403);

    const ownRead = await apiRequest(`/notifications/${targetNotifId}/read`, {
      method: 'PATCH',
      token: tokens.rep1,
    });
    assert.equal(ownRead.status, 200);
  });

  it('11. Analytics dashboard aggregates real MongoDB records and enforces role scope', async () => {
    const adminDash = await apiRequest('/analytics/dashboard', {
      token: tokens.admin,
    });
    assert.equal(adminDash.status, 200);
    const { kpis, charts } = adminDash.json.data;

    assert.equal(kpis.totalCompanies, 2);
    assert.equal(kpis.totalContacts, 1);
    assert.equal(kpis.highIntentAccounts, 1);
    assert.equal(kpis.activeCampaigns, 1);
    assert.equal(kpis.convertedLeads, 1);
    assert.equal(kpis.totalLeads, 3); // Lead A (Converted), Lead B (Proposal 500k), Website Enquiry Lead (New 450k)
    assert.equal(kpis.revenuePipeline, 950000); // Open leads only: 500k + 450k
    assert.equal(charts.leadsByStatus.length, 7);
    assert.ok(charts.companiesByIndustry.length >= 2);
    assert.equal(charts.monthlyLeadGeneration.length, 6);
    assert.equal(charts.campaignPerformance.length, 1);
    assert.ok(charts.highIntentCompanies.length >= 1);
    assert.equal(charts.salesRepPerformance.length, 2);

    // Sales Rep 2 dashboard is strictly scoped to Rep 2's records (Company B + Lead B)
    const rep2Dash = await apiRequest('/analytics/dashboard', {
      token: tokens.rep2,
    });
    assert.equal(rep2Dash.status, 200);
    assert.equal(rep2Dash.json.data.kpis.totalCompanies, 1);
    assert.equal(rep2Dash.json.data.kpis.totalLeads, 1);
    assert.equal(rep2Dash.json.data.kpis.revenuePipeline, 500000);
  });

  it('12. Soft-archiving a company removes it from active listings while preserving history', async () => {
    const archRes = await apiRequest(`/companies/${companyB._id}`, {
      method: 'DELETE',
      token: tokens.salesManager,
    });
    assert.equal(archRes.status, 200);
    assert.equal(archRes.json.data.archived, true);

    const activeCompanies = await apiRequest('/companies', {
      token: tokens.admin,
    });
    assert.equal(activeCompanies.json.data.items.length, 1);
  });

  it('13. Health readiness & liveness probes report database ping and memory metrics', async () => {
    const liveRes = await apiRequest('/health/live');
    assert.equal(liveRes.status, 200);
    assert.equal(liveRes.json.status, 'alive');

    const readyRes = await apiRequest('/health/ready');
    assert.equal(readyRes.status, 200);
    assert.equal(readyRes.json.status, 'ok');
    assert.equal(readyRes.json.database.state, 'connected');
    assert.equal(typeof readyRes.json.database.pingMs, 'number');
    assert.equal(typeof readyRes.json.memoryRssMB, 'number');
  });

  it('14. Analytics date range filtering validates custom bounds and returns window metadata', async () => {
    const dash7d = await apiRequest('/analytics/dashboard?range=7d', {
      token: tokens.admin,
    });
    assert.equal(dash7d.status, 200);
    assert.equal(dash7d.json.data.dateRange.range, '7d');
    assert.ok(dash7d.json.data.dateRange.startDate);
    assert.ok(dash7d.json.data.generatedAt);

    const badCustom = await apiRequest('/analytics/dashboard?range=custom', {
      token: tokens.admin,
    });
    assert.equal(badCustom.status, 400);
    assert.equal(badCustom.json.error.code, 'VALIDATION_ERROR');
  });

  it('15. Request sanitization middleware strips NoSQL operator keys from JSON payloads', async () => {
    // Sending $ne in login body should be stripped so it never acts as a Mongo query operator
    const res = await apiRequest('/auth/login', {
      method: 'POST',
      body: {
        email: { $ne: null },
        password: 'Password@123',
      },
    });
    assert.equal(res.status, 400);
  });

  it('16. Bulk leads update, tasks completion, and RBAC scope enforcement', async () => {
    // Create two leads on companyA assigned to Rep 1
    const l1 = await apiRequest('/leads', {
      method: 'POST',
      token: tokens.salesManager,
      body: {
        title: 'Bulk Lead One',
        companyId: companyA._id,
        assignedTo: users.rep1._id,
        estimatedValue: 100000,
      },
    });
    const l2 = await apiRequest('/leads', {
      method: 'POST',
      token: tokens.salesManager,
      body: {
        title: 'Bulk Lead Two',
        companyId: companyA._id,
        assignedTo: users.rep1._id,
        estimatedValue: 150000,
      },
    });
    assert.equal(l1.status, 201);
    assert.equal(l2.status, 201);
    const bulkLeadIds = [l1.json.data.lead._id, l2.json.data.lead._id];

    // Sales Rep cannot reassign leads via bulk-update (403)
    const repReassign = await apiRequest('/leads/bulk-update', {
      method: 'POST',
      token: tokens.rep1,
      body: { ids: bulkLeadIds, assignedTo: users.rep2._id },
    });
    assert.equal(repReassign.status, 403);

    // Rep 2 cannot bulk-update Rep 1's leads (403)
    const rep2Cross = await apiRequest('/leads/bulk-update', {
      method: 'POST',
      token: tokens.rep2,
      body: { ids: bulkLeadIds, status: 'Qualified' },
    });
    assert.equal(rep2Cross.status, 403);

    // Rep 1 can bulk-update status on own assigned leads
    const rep1Bulk = await apiRequest('/leads/bulk-update', {
      method: 'POST',
      token: tokens.rep1,
      body: { ids: bulkLeadIds, status: 'Qualified' },
    });
    assert.equal(rep1Bulk.status, 200);
    assert.equal(rep1Bulk.json.data.updatedCount, 2);

    // Task bulk-complete enforces assignment scope
    const t1 = await apiRequest('/tasks', {
      method: 'POST',
      token: tokens.rep1,
      body: {
        title: 'Bulk Task Alpha',
        companyId: companyA._id,
        dueAt: new Date(Date.now() + 48 * 3600 * 1000).toISOString(),
      },
    });
    assert.equal(t1.status, 201);
    const taskIds = [t1.json.data.task._id];

    const rep2Complete = await apiRequest('/tasks/bulk-complete', {
      method: 'POST',
      token: tokens.rep2,
      body: { ids: taskIds },
    });
    assert.equal(rep2Complete.status, 403);

    const rep1Complete = await apiRequest('/tasks/bulk-complete', {
      method: 'POST',
      token: tokens.rep1,
      body: { ids: taskIds },
    });
    assert.equal(rep1Complete.status, 200);
    assert.equal(rep1Complete.json.data.completedCount, 1);
  });

  it('17. Sorting parameters and bulk archive/delete operations obey RBAC rules', async () => {
    // Contact sorting & bulk-delete RBAC
    const sortedContacts = await apiRequest('/contacts?sortBy=firstName&sortOrder=asc', {
      token: tokens.admin,
    });
    assert.equal(sortedContacts.status, 200);

    const extraContact = await apiRequest('/contacts', {
      method: 'POST',
      token: tokens.rep1,
      body: {
        firstName: 'Zara',
        lastName: 'Kapoor',
        email: 'zara.kapoor@rajputana.example.com',
        designation: 'Procurement Head',
        companyId: companyA._id,
      },
    });
    assert.equal(extraContact.status, 201);

    const repBulkDel = await apiRequest('/contacts/bulk-delete', {
      method: 'POST',
      token: tokens.rep1,
      body: { ids: [extraContact.json.data.contact._id] },
    });
    assert.equal(repBulkDel.status, 403);

    const mgrBulkDel = await apiRequest('/contacts/bulk-delete', {
      method: 'POST',
      token: tokens.salesManager,
      body: { ids: [extraContact.json.data.contact._id] },
    });
    assert.equal(mgrBulkDel.status, 200);
    assert.equal(mgrBulkDel.json.data.deletedCount, 1);

    // Campaign sorting & bulk-archive
    const sortedCampaigns = await apiRequest('/campaigns?sortBy=name&sortOrder=asc', {
      token: tokens.marketing,
    });
    assert.equal(sortedCampaigns.status, 200);

    const campBulkArch = await apiRequest('/campaigns/bulk-archive', {
      method: 'POST',
      token: tokens.marketing,
      body: { ids: [campaignA._id] },
    });
    assert.equal(campBulkArch.status, 200);
    assert.equal(campBulkArch.json.data.archivedCount, 1);

    // Bulk archive remaining companyA via Admin
    const compBulkArch = await apiRequest('/companies/bulk-archive', {
      method: 'POST',
      token: tokens.admin,
      body: { ids: [companyA._id] },
    });
    assert.equal(compBulkArch.status, 200);
    assert.equal(compBulkArch.json.data.archivedCount, 1);
  });

  it('18. Multer file upload validates RBAC roles, rejects disallowed MIME/extensions, and stores valid CSV', async () => {
    const csvForm = new FormData();
    csvForm.append('file', new Blob(['company,score\nRajputana,85\n'], { type: 'text/csv' }), 'accounts.csv');

    // Sales Rep is forbidden (403)
    const repRes = await fetch(`${baseUrl}/files/upload`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${tokens.rep1}` },
      body: csvForm,
    });
    assert.equal(repRes.status, 403);

    // Unsupported file type rejected (400)
    const badForm = new FormData();
    badForm.append('file', new Blob(['bad'], { type: 'application/x-msdownload' }), 'malware.exe');
    const badRes = await fetch(`${baseUrl}/files/upload`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${tokens.marketing}` },
      body: badForm,
    });
    assert.equal(badRes.status, 400);

    // Marketing Manager valid CSV upload succeeds (201)
    const validForm = new FormData();
    validForm.append('file', new Blob(['company,score\nRajputana,85\n'], { type: 'text/csv' }), 'accounts.csv');
    const okRes = await fetch(`${baseUrl}/files/upload`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${tokens.marketing}` },
      body: validForm,
    });
    const okJson = await okRes.json();
    assert.equal(okRes.status, 201);
    assert.equal(okJson.data.originalName, 'accounts.csv');
    assert.equal(okJson.data.mimeType, 'text/csv');

    // Clean up test upload artifact
    const uploadedPath = path.resolve(env.serverRoot, env.UPLOAD_DIR, okJson.data.filename);
    if (fs.existsSync(uploadedPath)) {
      fs.unlinkSync(uploadedPath);
    }
  });

  it('19. Rejects non-admin approval/rejection, blocks rejected login, and allows Admin restore', async () => {
    const regApplicant = await apiRequest('/auth/register', {
      method: 'POST',
      body: {
        name: 'Applicant Test',
        email: 'applicant@test.example.com',
        password: 'Password123',
        companyName: 'Jaipur Gem House',
      },
    });
    assert.equal(regApplicant.status, 201);
    const appId = regApplicant.json.data.user._id;

    // Non-admin (Sales Manager & Rep) cannot approve or reject
    const smApprove = await apiRequest(`/users/${appId}/approve`, {
      method: 'POST',
      token: tokens.salesManager,
      body: { role: 'Sales Representative' },
    });
    assert.equal(smApprove.status, 403);

    const repReject = await apiRequest(`/users/${appId}/reject`, {
      method: 'POST',
      token: tokens.rep1,
      body: { reason: 'Not permitted' },
    });
    assert.equal(repReject.status, 403);

    // Admin rejects with reason
    const rejectRes = await apiRequest(`/users/${appId}/reject`, {
      method: 'POST',
      token: tokens.admin,
      body: { reason: 'Unverified corporate domain' },
    });
    assert.equal(rejectRes.status, 200);
    assert.equal(rejectRes.json.data.user.status, 'Rejected');

    // Rejected user cannot login
    const rejLogin = await apiRequest('/auth/login', {
      method: 'POST',
      body: { email: 'applicant@test.example.com', password: 'Password123' },
    });
    assert.equal(rejLogin.status, 403);
    assert.equal(rejLogin.json.error.code, 'ACCOUNT_REJECTED');

    // Admin restores rejected application to Pending Approval
    const restoreRes = await apiRequest(`/users/${appId}/restore`, {
      method: 'POST',
      token: tokens.admin,
    });
    assert.equal(restoreRes.status, 200);
    assert.equal(restoreRes.json.data.user.status, 'Pending Approval');
  });

  it('20. Teams hierarchy, self-manager / circular-manager guards, and suspension/reactivation', async () => {
    // Create Team
    const teamRes = await apiRequest('/teams', {
      method: 'POST',
      token: tokens.admin,
      body: {
        name: 'West India Enterprise',
        department: 'Sales',
        managerId: users.salesManager._id,
        members: [users.rep1._id],
      },
    });
    assert.equal(teamRes.status, 201);
    assert.equal(teamRes.json.data.team.name, 'West India Enterprise');

    // Self-manager blocked
    const selfMgr = await apiRequest(`/users/${users.rep1._id}`, {
      method: 'PATCH',
      token: tokens.admin,
      body: { managerId: users.rep1._id },
    });
    assert.equal(selfMgr.status, 400);
    assert.equal(selfMgr.json.error.code, 'SELF_MANAGER_BLOCKED');

    // Circular manager blocked (make salesManager report to rep1 while rep1 reports to salesManager)
    const circularMgr = await apiRequest(`/users/${users.salesManager._id}`, {
      method: 'PATCH',
      token: tokens.admin,
      body: { managerId: users.rep1._id },
    });
    assert.equal(circularMgr.status, 400);
    assert.equal(circularMgr.json.error.code, 'CIRCULAR_MANAGER_HIERARCHY');

    // Create a dedicated user to test Suspend & Reactivate
    const suspUserRes = await apiRequest('/users', {
      method: 'POST',
      token: tokens.admin,
      body: {
        name: 'Suspend Target',
        email: 'suspend.target@test.example.com',
        password: 'Password123',
        role: 'Sales Representative',
      },
    });
    assert.equal(suspUserRes.status, 201);
    const suspUserId = suspUserRes.json.data.user._id;

    // Suspend & Reactivate
    const suspendRes = await apiRequest(`/users/${suspUserId}/status`, {
      method: 'PATCH',
      token: tokens.admin,
      body: { status: 'Suspended', reason: 'Policy review' },
    });
    assert.equal(suspendRes.status, 200);
    assert.equal(suspendRes.json.data.user.status, 'Suspended');

    const suspLogin = await apiRequest('/auth/login', {
      method: 'POST',
      body: { email: 'suspend.target@test.example.com', password: 'Password123' },
    });
    assert.equal(suspLogin.status, 403);
    assert.equal(suspLogin.json.error.code, 'ACCOUNT_SUSPENDED');

    const reactivateRes = await apiRequest(`/users/${suspUserId}/status`, {
      method: 'PATCH',
      token: tokens.admin,
      body: { status: 'Active' },
    });
    assert.equal(reactivateRes.status, 200);
    assert.equal(reactivateRes.json.data.user.status, 'Active');
  });

  it('21. Profile preferences, self-role escalation rejection, sessions, and immutable Admin Audit Logs', async () => {
    // Ordinary user updating profile works; role cannot be changed via profile
    const profRes = await apiRequest('/profile', {
      method: 'PATCH',
      token: tokens.rep1,
      body: { displayName: 'Rep One Display', bio: 'Jewellery ERP specialist', role: 'Admin' },
    });
    assert.equal(profRes.status, 200);
    assert.equal(profRes.json.data.user.displayName, 'Rep One Display');
    assert.equal(profRes.json.data.user.role, 'Sales Representative');

    // Security alerts cannot be turned off via preferences
    const prefRes = await apiRequest('/profile/preferences', {
      method: 'PATCH',
      token: tokens.rep1,
      body: {
        notificationPreferences: { securityAlerts: false, newLead: false },
        appearancePreferences: { tableDensity: 'compact', defaultDateRange: '90d' },
      },
    });
    assert.equal(prefRes.status, 200);
    assert.equal(prefRes.json.data.notificationPreferences.securityAlerts, true);
    assert.equal(prefRes.json.data.notificationPreferences.newLead, false);
    assert.equal(prefRes.json.data.appearancePreferences.tableDensity, 'compact');

    // Audit Logs accessible to Admin, rejected for non-Admin
    const repAudit = await apiRequest('/admin/audit-logs', { token: tokens.rep1 });
    assert.equal(repAudit.status, 403);

    const adminAudit = await apiRequest('/admin/audit-logs', { token: tokens.admin });
    assert.equal(adminAudit.status, 200);
    assert.ok(adminAudit.json.data.items.length > 0);
    const serialized = JSON.stringify(adminAudit.json.data.items);
    assert.ok(!serialized.includes('Password123'));
  });

  it('22. Public signup saves requestedRole, blocks Admin selection, and exempts existing Admins from signup approval', async () => {
    // Attempt requesting Admin role via public signup -> rejected 400
    const adminReq = await apiRequest('/auth/register', {
      method: 'POST',
      body: {
        name: 'Sneaky User',
        email: 'sneaky@test.example.com',
        password: 'Password123',
        requestedRole: 'Admin',
      },
    });
    assert.equal(adminReq.status, 400);

    // Valid allowed requestedRole (Marketing Manager) stored cleanly as Pending Approval
    const validReq = await apiRequest('/auth/register', {
      method: 'POST',
      body: {
        name: 'Requested MM',
        email: 'req.mm@test.example.com',
        password: 'Password123',
        companyName: 'Kundan Co',
        requestedRole: 'Marketing Manager',
      },
    });
    assert.equal(validReq.status, 201);
    assert.equal(validReq.json.data.user.requestedRole, 'Marketing Manager');
    assert.equal(validReq.json.data.user.status, 'Pending Approval');

    // Existing Admin account in Pending Approval bypasses regular signup approval with valid password
    const existingAdmin = await User.create({
      name: 'Direct Admin',
      username: 'directadmin',
      email: 'direct.admin@test.example.com',
      passwordHash: (await User.findById(users.admin._id).select('+passwordHash').lean()).passwordHash,
      role: 'Admin',
      status: 'Pending Approval',
    });

    // Wrong password for existing Admin is STILL rejected (401)
    const badAdminLogin = await apiRequest('/auth/login', {
      method: 'POST',
      body: { email: existingAdmin.email, password: 'WrongPassword99' },
    });
    assert.equal(badAdminLogin.status, 401);

    // Valid password for existing Admin succeeds directly without regular approval
    const okAdminLogin = await apiRequest('/auth/login', {
      method: 'POST',
      body: { email: existingAdmin.email, password: 'Password123' },
    });
    assert.equal(okAdminLogin.status, 200);
    assert.equal(okAdminLogin.json.data.user.role, 'Admin');
    assert.equal(okAdminLogin.json.data.user.status, 'Active');
    assert.equal(okAdminLogin.json.data.user.username, 'directadmin');
  });

  it('23. Demo Access request routes directly to responsible Admin, avoids Pending Approvals, and deduplicates notifications', async () => {
    const submit1 = await apiRequest('/demo-requests', {
      method: 'POST',
      body: {
        requesterName: 'Priya Shah',
        email: 'priya.shah@enterprise.example.com',
        companyName: 'Shah Bullion House',
        phone: '+91 98200 77889',
        message: 'Need a walkthrough for 25 sales reps.',
      },
    });
    assert.equal(submit1.status, 201);
    assert.equal(submit1.json.data.duplicate, false);
    assert.equal(submit1.json.data.routedToAdmin, true);
    // Private Admin email must not leak on public response
    assert.ok(!JSON.stringify(submit1.json).includes('admin@test.example.com'));

    // Duplicate submission does NOT create duplicate notification
    const submit2 = await apiRequest('/demo-requests', {
      method: 'POST',
      body: {
        requesterName: 'Priya Shah',
        email: 'priya.shah@enterprise.example.com',
        companyName: 'Shah Bullion House',
        phone: '+91 98200 77889',
        message: 'Need a walkthrough for 25 sales reps.',
      },
    });
    assert.equal(submit2.status, 200);
    assert.equal(submit2.json.data.duplicate, true);

    // Must NOT appear in Pending Approvals
    const approvalsRes = await apiRequest('/users/approvals', { token: tokens.admin });
    assert.equal(approvalsRes.status, 200);
    assert.ok(
      !approvalsRes.json.data.items.some(
        (u) => u.email === 'priya.shah@enterprise.example.com'
      )
    );

    // Non-admin cannot view Demo Access requests
    const repDemoRes = await apiRequest('/demo-requests', { token: tokens.rep1 });
    assert.equal(repDemoRes.status, 403);

    // Admin sees request with responsible Admin name & username
    const adminDemoRes = await apiRequest('/demo-requests', { token: tokens.admin });
    assert.equal(adminDemoRes.status, 200);
    const reqItem = adminDemoRes.json.data.items.find(
      (i) => i.email === 'priya.shah@enterprise.example.com'
    );
    assert.ok(reqItem);
    assert.equal(reqItem.assignedAdminName, users.admin.name);
    assert.ok(reqItem.assignedAdminUsername.length > 0);

    // Admin received exactly 1 DEMO_ACCESS_REQUEST notification for this request
    const notifRes = await apiRequest('/notifications', { token: tokens.admin });
    const demoNotifs = notifRes.json.data.items.filter(
      (n) =>
        n.type === 'DEMO_ACCESS_REQUEST' &&
        n.message.includes('priya.shah@enterprise.example.com')
    );
    assert.equal(demoNotifs.length, 1);
    assert.ok(demoNotifs[0].title.includes(users.admin.name));
  });
});
