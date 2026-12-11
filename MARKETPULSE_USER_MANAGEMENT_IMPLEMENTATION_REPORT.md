# MarketPulse — Enterprise User Management, Approval Workflow, RBAC & My Profile Implementation Report

**Platform:** MarketPulse — AI-Powered B2B Sales & Marketing Intelligence Platform  
**Date:** 2026-12-11  
**Architecture:** MERN Modular Monolith (MongoDB, Express.js, React 19 + Vite, Node.js)  

---

## 1. Existing Implementation Audit

Before implementing changes, `server/src/modules/auth/`, `server/src/modules/users/`, `server/src/middleware/`, `client/src/features/auth/`, `client/src/features/users/`, and `server/tests/integration/api.integration.test.js` were inspected:
- **Gaps Identified:** Public `/auth/register` previously activated new users immediately as `Active` `Sales Representative` and issued a session cookie; only `Active`/`Inactive` statuses existed; no approval/rejection/activation token lifecycle existed; no Team/Manager hierarchy model or circular-manager checks existed; no immutable Admin AuditLog model or `/admin/audit-logs` API existed; `ProfilePage` only supported basic fields and password change without active sessions, preferences persistence, avatar upload, or personal activity timeline.

---

## 2. New Features Implemented

1. **Registration with Mandatory Admin Approval** (`Pending Approval` → `Approved – Awaiting Activation` → `Active`, plus `Rejected`, `Suspended`, `Deactivated`, `Inactive`).
2. **Enterprise Admin User Management** (`All Users`, `Pending Approvals`, `Active Users`, `Suspended Users`, `Rejected Applications`, `Teams`, `Roles & Permissions`, `Audit Logs`) with summary KPIs, search, filters, sorting, and server-side pagination.
3. **Granular Permission-Based RBAC (`PERMISSIONS` + `ROLE_PERMISSIONS`)** enforced at Express middleware boundaries.
4. **Team & Reporting Manager Hierarchy** with self-manager and circular-manager prevention.
5. **Redesigned My Profile & Account Settings Center** (Personal Info + avatar upload, Read-only Professional Details, Account Info, Security & Active Sessions, Notification Preferences, Appearance Preferences, Personal Activity & Login History).
6. **Immutable Admin Audit Logs & Session Tracking (`AuditLog`, `UserSession`)**.
7. **Transactional Email Provider Abstraction (`server/src/shared/email/email.service.js`)** reporting `EMAIL_PROVIDER_NOT_CONFIGURED` honestly when unconfigured.

---

## 3. Signup & Approval Workflow

- **Public Signup (`POST /api/auth/register` & `RegisterPage.jsx`)**:
  - Collects Full Name, Work Email, Phone, Company Name, Job Title, Department, optional Requested Job Function, optional Registration Note, Password, and explicit Terms & Privacy Policy acceptance.
  - Ignores/blocks privilege-escalation fields (`role`, `isAdmin`, `status`, `permissions`).
  - Creates user in `Pending Approval` without issuing any JWT or `HttpOnly` cookie, renders the **Registration Pending Approval** confirmation screen, notifies active Admins (`REGISTRATION_SUBMITTED`), and records an audit entry.
- **Approval / Rejection (`UsersPage.jsx` + `UserModals.jsx`)**:
  - Admin opens Approve modal, assigns required Role, optional Team, Reporting Manager, Department, and internal note → transitions to `Approved – Awaiting Activation` and generates a 48h SHA-256 hashed single-use activation token (`POST /api/users/:id/approve`).
  - Admin Reject requires a rejection reason (`POST /api/users/:id/reject`), preserves the record for compliance, blocks login (`403 ACCOUNT_REJECTED`), and allows explicit Admin restore (`POST /api/users/:id/restore`).
- **Activation (`POST /api/auth/activate` & `ActivateAccountPage.jsx`)**:
  - Validates single-use hashed token & expiry, optionally sets password for Admin-invited accounts, sets `status: 'Active'`, `emailVerified: true`, `activatedAt`, and invalidates token reuse.

---

## 4. Admin User Management

Implemented in [UsersPage.jsx](client/src/features/users/UsersPage.jsx), [UserModals.jsx](client/src/features/users/components/UserModals.jsx), [user.service.js](server/src/modules/users/user.service.js), and [user.routes.js](server/src/modules/users/user.routes.js):
- Invite User (never exposes or displays permanent passwords; issues one-time activation token), Edit User, Change Role, Suspend / Reactivate, Revoke Sessions, Resend Activation Link, Admin Reset Password, View User Activity & Login History, Soft-Deactivate when CRM leads/tasks exist, and Last-Active-Admin protection.

---

## 5. Role & Permission Matrix

Defined in [rbac.middleware.js](server/src/middleware/rbac.middleware.js) and exposed read-only at `GET /api/admin/roles-permissions`:
- **Admin:** All 22 granular permissions (`users.*`, `teams.*`, `companies.*`, `leads.*`, `campaigns.manage`, `analytics.view`, `audit_logs.view`, `settings.manage`, `profile.manage`).
- **Sales Manager:** `users.view` (scoped), `teams.view`, `companies.view/create/update`, `leads.view/create/assign`, `analytics.view`, `profile.manage`.
- **Sales Representative:** `companies.view`, `leads.view/create`, `analytics.view`, `profile.manage`.
- **Marketing Manager:** `companies.view`, `campaigns.manage`, `analytics.view`, `profile.manage`.

---

## 6. Team Management

Implemented in [team.model.js](server/src/modules/teams/team.model.js), [team.service.js](server/src/modules/teams/team.service.js), [team.routes.js](server/src/modules/teams/team.routes.js), and [TeamsTab.jsx](client/src/features/users/components/TeamsTab.jsx):
- Create/edit teams, assign team managers (automatically updating member `managerId` and `teamId`), add/remove members, enforce circular-hierarchy and self-manager blocks, and trigger `TEAM_ASSIGNED` notifications + audit logs.

---

## 7. My Profile & Security Settings

Implemented in [ProfilePage.jsx](client/src/features/auth/ProfilePage.jsx), [profile.service.js](server/src/modules/profile/profile.service.js), and [profile.routes.js](server/src/modules/profile/profile.routes.js):
- **Personal Information & Avatar:** Update Full Name, Display Name, Phone, Location, Bio, Job Title, Department, and upload PNG/JPG/WebP avatar via Multer (`POST /api/profile/avatar`).
- **Professional & Account Details:** Read-only Role, Account Status, Team, Reporting Manager, Employee ID, Created/Activated/Last-Login timestamps, Email Verified status.
- **Security & Active Sessions:** Current-password-verified password change (increments `tokenVersion` and revokes old sessions), view active `UserSession` records, revoke individual sessions, Logout From All Devices (`POST /api/profile/sessions/revoke-all`), Forgot/Reset Password flow (`/forgot-password`, `/reset-password`).
- **Preferences & Activity:** Notification preferences (`securityAlerts` locked true), Appearance preferences (theme, language, timezone, default date range, table density), and Personal CRM + Login History viewer.

---

## 8. Notification & Email Configuration

- Extended [notification.model.js](server/src/modules/notifications/notification.model.js) with lifecycle types (`REGISTRATION_SUBMITTED`, `REGISTRATION_APPROVED`, `REGISTRATION_REJECTED`, `ACCOUNT_ACTIVATED`, `INVITATION_SENT`, `ROLE_CHANGED`, `TEAM_ASSIGNED`, `ACCOUNT_SUSPENDED`, `ACCOUNT_REACTIVATED`, `PASSWORD_CHANGED`, `PASSWORD_RESET_REQUESTED`, `SESSION_REVOKED`).
- Added [email.service.js](server/src/shared/email/email.service.js) with optional environment variables in [server/.env.example](server/.env.example) (`EMAIL_PROVIDER`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM`). When `EMAIL_PROVIDER=none`, the Admin UI displays the one-time activation token directly in `TokenNoticeModal` without pretending an email was sent.

---

## 9. Database Changes & API Endpoints

- **Schemas:** Extended `User` (`user.model.js`), extended `Notification` (`notification.model.js`), and added `Team` (`team.model.js`), `AuditLog` (`audit.model.js`), and `UserSession` (`session.model.js`) with TTL auto-expiry index on `expiresAt`.
- **Endpoints Added/Updated:**
  - Auth: `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `POST /api/auth/activate`, `POST /api/auth/forgot-password`, `POST /api/auth/reset-password`, `GET /api/auth/me`.
  - Users & Approvals: `GET /api/users`, `GET /api/users/approvals`, `POST /api/users/invite`, `POST /api/users/:id/approve`, `POST /api/users/:id/reject`, `POST /api/users/:id/restore`, `POST /api/users/:id/resend-invitation`, `POST /api/users/:id/revoke-sessions`, `POST /api/users/:id/reset-password`, `GET /api/users/:id/activity`, `PATCH /api/users/:id/role`, `PATCH /api/users/:id/status`, `PUT/PATCH /api/users/:id`, `DELETE /api/users/:id`.
  - Teams: `GET /api/teams`, `POST /api/teams`, `PATCH /api/teams/:id`, `POST /api/teams/:id/members`, `DELETE /api/teams/:id/members/:userId`.
  - Profile: `GET/PATCH /api/profile`, `POST /api/profile/avatar`, `PATCH /api/profile/password`, `GET/PATCH /api/profile/preferences`, `GET /api/profile/sessions`, `DELETE /api/profile/sessions/:id`, `POST /api/profile/sessions/revoke-all`, `GET /api/profile/activity`.
  - Admin Audit & RBAC: `GET /api/admin/audit-logs`, `GET /api/admin/roles-permissions`.

---

## 10. Verification & Feature Status Table

| Feature / Area | Status | Evidence |
|---|---|---|
| Public Registration → Pending Approval & Escalation Block | **PASS** | `api.integration.test.js` Test 2, `app.test.jsx` RegisterPage test |
| Admin Approval, Role Assignment, Activation & Token Single-Use | **PASS** | `api.integration.test.js` Test 3 (`approve`, `activate`, reuse blocked) |
| Rejection, Login Blocking & Admin Restore | **PASS** | `api.integration.test.js` Test 19 |
| Granular RBAC & Mass-Assignment / Self-Role Escalation Prevention | **PASS** | `rbac.middleware.js`, `api.integration.test.js` Tests 19 & 21 |
| Teams, Manager Assignment & Circular-Hierarchy Guard | **PASS** | `team.service.js`, `api.integration.test.js` Test 20 |
| Suspend / Reactivate & Last-Active-Admin Guard | **PASS** | `user.service.js`, `api.integration.test.js` Test 20 |
| Redesigned My Profile, Preferences, Sessions & Audit Logs | **PASS** | `api.integration.test.js` Test 21, `app.test.jsx` ProfilePage test |
| ESLint (`server`, `client`, `demo-website`) | **PASS** | `npm run lint` (`0` errors, `0` warnings) |
| Full Test Suites (`31` server + `15` client + `7` demo-website) | **PASS** | `npm test` (**53 / 53 passed**) |
| Production Builds (`client` + `demo-website`) | **PASS** | `npm run build` (`1.18s` + `930ms`, zero warnings) |
| Live Transactional SMTP Email Delivery | **NOT IMPLEMENTED** | Intentional provider abstraction (`EMAIL_PROVIDER=none`); awaits SMTP credentials |
| Admin User Impersonation | **NOT IMPLEMENTED** | Optional Phase 8 omitted to preserve strict RBAC isolation |
| TOTP Two-Factor Authentication | **NOT IMPLEMENTED** | Deferred; password, session revocation, and login history active |

---

## 11. Remaining Limitations & Deployment Notes

1. **SMTP Provider:** Configure `EMAIL_PROVIDER`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, and `EMAIL_FROM` + wire a nodemailer/API transport inside `server/src/shared/email/email.service.js` if automated email delivery is desired in production; otherwise Admins copy one-time tokens from `TokenNoticeModal`.
2. **Existing Database Accounts:** Existing `Active` user documents remain seamlessly compatible; run `npm run seed` only on fresh evaluation databases.
