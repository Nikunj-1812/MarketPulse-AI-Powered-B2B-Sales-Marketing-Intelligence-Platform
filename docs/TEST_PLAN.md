# MarketPulse — Verification & Test Plan (`docs/TEST_PLAN.md`)

## 1. Automated Test Suites

| Layer | Runner & Command | Files | Scenarios Verified |
|---|---|---|---|
| **Backend Unit Tests** | `npm --prefix server test` (`node:test`) | `server/tests/unit/intent.test.js`, `server/tests/unit/securityAndReliability.test.js` | Exact activity point weights (`+5, +10, +20, +15, +30, +10`), boundary classifications (`0, 39, 40, 69, 70, 100`), 30m/24h repeat-visit rule, score cap at `100`, NoSQL `$`/`.` sanitization (`stripUnsafeKeys`), log credential redaction (`redactSensitiveData`), analytics date-window parsing & validation, and HTTP `429` rate-limiter JSON envelope |
| **Backend Integration, Security & Socket.IO Tests** | `npm --prefix server test` (`node:test` + isolated `marketpulse_autotest` DB) | `server/tests/integration/api.integration.test.js` | Health readiness/liveness probes (`dbPingMs`, `memoryRssMB`), registration validation, privilege-escalation block, bcrypt hashing, HttpOnly cookie, login errors, `tokenVersion` revocation on password change, NoSQL injection stripping, 4-role RBAC enforcement, horizontal Sales Rep isolation (`403`), Company/Contact/Lead/Campaign/Task CRUD, sorting, bulk actions & RBAC scope checks, public Demo Website tracking (`demoVisitorKey`), idempotency replay protection, Socket.IO handshake auth & live `HIGH_INTENT_COMPANY` push, Campaign `CampaignAccounts` & `CAMPAIGN_TARGET_REACHED`, Task `Overdue` derivation & `TASK_DUE_SOON`, MongoDB Dashboard Analytics aggregation & date range filtering |
| **Frontend Component & RBAC UI Tests** | `npm --prefix client test` (`vitest` + `@testing-library/react`) | `client/src/test/app.test.jsx` | Login form validation, Demo Quick Fill behavior, role-scoped sidebar navigation (`Admin` vs `Sales Representative`), non-color-only accessible status & intent badges, `BrandedLoadingScreen` & layout-matched Skeleton components, `AppErrorBoundary` crash capture & reset recovery, `ColumnVisibilityMenu`, `BulkActionBar`, `ConfirmDialog`, and `DashboardPage` error-retry + date-range selection |
| **Static Analysis & Production Builds** | `npm run lint` & `npm run build` | `server/`, `client/`, `demo-website/` | ESLint v10 across all three apps + Vite production bundle compilation for both React apps |

---

## 2. Source Requirement Traceability Matrix

| Source Module / Requirement (`PROJECT DOCUMENTATION.docx.pdf`) | Backend Implementation | Frontend / Demo Implementation | Automated Test Coverage |
|---|---|---|---|
| **M1:** Auth, bcrypt, JWT, protected routes, RBAC, profile, password change | `server/src/modules/auth/*`, `users/*`, `middleware/auth.middleware.js`, `rbac.middleware.js` | `LoginPage.jsx`, `RegisterPage.jsx`, `ProfilePage.jsx`, `UsersPage.jsx`, `ProtectedRoute.jsx` | `api.integration.test.js` (#2–#5), `app.test.jsx` |
| **M2:** Companies CRUD, archive, search, filter, sort, pagination, details | `server/src/modules/companies/*` | `CompaniesPage.jsx`, `CompanyFormModal.jsx`, `CompanyDetailsPage.jsx` | `api.integration.test.js` (#6, #12) |
| **M3:** Contacts CRUD & Leads 7-stage pipeline, assignment, notes, follow-ups | `server/src/modules/contacts/*`, `leads/*` | `ContactsPage.jsx`, `LeadsPage.jsx`, `LeadFormModal.jsx`, `LeadNotesModal.jsx` | `api.integration.test.js` (#7, #9) |
| **M4:** Separate Jewellery ERP Demo Website (6 sections) & visitor tracking | `server/src/modules/activities/*`, `/api/brochure/download` | `demo-website/src/*` (`Home`, `Product`, `Pricing`, `About`, `Contact`, `Brochure`) | `api.integration.test.js` (#8) |
| **M5:** Backend Intent Scoring Engine (`0–100`, Low/Med/High, breakdown, idempotent) | `server/src/modules/intent/*` | `CompanyDetailsPage.jsx` (Score gauge + breakdown ledger), `IntentBadge` | `intent.test.js` (4 tests), `api.integration.test.js` (#8) |
| **M6:** Campaigns CRUD, audience targeting, `CampaignAccounts`, 5 analytics metrics | `server/src/modules/campaigns/*` | `CampaignsPage.jsx`, `CampaignFormModal.jsx`, `CampaignDetailsPage.jsx` | `api.integration.test.js` (#9) |
| **M7:** Analytics Dashboard (8 KPIs + 6 MongoDB aggregation charts) | `server/src/modules/analytics/*` | `DashboardPage.jsx` (Recharts visualizations) | `api.integration.test.js` (#11) |
| **M8:** Tasks (Pending/In Progress/Completed/Overdue) + Persistent & Socket.IO Notifications | `server/src/modules/tasks/*`, `notifications/*`, `sockets/socketServer.js` | `TasksPage.jsx`, `NotificationsPage.jsx`, `SocketProvider.jsx` | `api.integration.test.js` (#8, #9, #10) |
