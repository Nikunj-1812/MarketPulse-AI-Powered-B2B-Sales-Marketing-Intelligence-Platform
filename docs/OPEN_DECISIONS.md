# MarketPulse — Open Decisions Register (`docs/OPEN_DECISIONS.md`)

**Purpose:** Record product, security, and data-lifecycle behaviors not fully specified by `PROJECT DOCUMENTATION.docx.pdf`. All items below keep configurable defaults in code so owner decisions apply cleanly without rewriting services.

---

## OD-01 — Repeated Website Visit Window & Frequency Cap (+10 Bonus)
- **Classification:** `[OPEN-DECISION]`
- **Why it matters:** The source brief assigns `+10` points to *Repeated Website Visits* and caps total company score at `100`, but does not define the repeat time window or frequency cap.
- **Options:**
  1. **Session-gap with 24h cap (Recommended):** Award `+10` when a visitor associated with the same company starts a new session at least **30 minutes** after a previous recorded activity (or triggers an explicit demo "Simulate Return Visit" session), capped at **once per 24 hours per company**.
  2. **Uncapped per new session:** Award `+10` on every distinct `sessionId` after the first session with no daily cap.
  3. **Once per company lifetime:** Award `+10` only on the second session ever recorded for a company.
- **Recommended default:** Option 1 (configurable via `INTENT_REPEAT_GAP_MINUTES=30` and `INTENT_REPEAT_COOLDOWN_HOURS=24`).
- **Consequences:** Prevents rapid page refreshes from inflating a company to High Intent while allowing realistic multi-day engagement demonstrations.
- **Approval status:** `[APPROVED-DECISION]` — Approved by Project Owner on 08 Dec 2026 (Recommended default selected).
- **Implementation status:** Configurable policy module in `server/src/modules/intent/intent.policy.js`.

---

## OD-02 — Event Types Qualifying for Repeat-Visit Detection
- **Classification:** `[OPEN-DECISION]`
- **Why it matters:** Determines which incoming demo website events can trigger automatic repeat-visit detection.
- **Options:**
  1. **Tracked page/action events (Recommended):** Any valid tracked website interaction (`HOMEPAGE_VISIT`, `PRODUCT_PAGE_VISIT`, `PRICING_PAGE_VISIT`, `BROCHURE_DOWNLOAD`, `CONTACT_FORM_SUBMISSION`) in a new qualifying session, plus explicit `REPEATED_VISIT` events.
  2. **Homepage visits only:** Only returning to `/` counts as a repeat visit.
- **Recommended default:** Option 1.
- **Consequences:** Visitors returning directly to `/pricing` or `/product` via a bookmark still receive the repeat-visit signal.
- **Approval status:** `[APPROVED-DECISION]` — Approved by Project Owner on 08 Dec 2026 (Recommended default selected).
- **Implementation status:** Configurable allowlist in `intent.policy.js`.

---

## OD-03 — Campaign Target Membership: Snapshot vs. Dynamic
- **Classification:** `[OPEN-DECISION]`
- **Why it matters:** Source requires the `CampaignAccounts` collection AND audience filter criteria (industry, location, minimum intent score, company size).
- **Options:**
  1. **Persisted snapshot in `CampaignAccounts` with explicit Re-sync & manual add/remove (Recommended):** Creating a campaign (or clicking "Sync Matching Accounts") queries matching companies and persists rows in `CampaignAccounts`. Marketing Managers can also manually add/remove target accounts without silent background mutations.
  2. **Purely dynamic query:** Recompute membership on every read without relying on `CampaignAccounts` as the source of truth.
- **Recommended default:** Option 1.
- **Consequences:** Uses `CampaignAccounts` meaningfully as required by the academic brief and keeps campaign denominators auditable and stable.
- **Approval status:** `[APPROVED-DECISION]` — Approved by Project Owner on 08 Dec 2026 (Recommended default selected).
- **Implementation status:** Implemented in `campaigns.service.js` with preview + sync + manual membership controls.

---

## OD-04 — Task `Overdue` State Handling
- **Classification:** `[OPEN-DECISION]` / `[RECOMMENDED]`
- **Why it matters:** Source lists four task statuses (`Pending`, `In Progress`, `Completed`, `Overdue`). Persisting `Overdue` without a cron job risks stale state when `dueAt` passes.
- **Options:**
  1. **Derived `Overdue` presentation & query support (Recommended):** Store workflow states (`Pending`, `In Progress`, `Completed`), compute `effectiveStatus = 'Overdue'` whenever `status !== 'Completed' && dueAt < now`, and translate `status=Overdue` filter queries into `{ status: { $ne: 'Completed' }, dueAt: { $lt: now } }`. Also allow explicit status updates cleanly.
  2. **Persisted `Overdue` via periodic background sweep only.**
- **Recommended default:** Option 1.
- **Consequences:** Zero stale overdue tasks; instant accuracy in tables, badges, and filters without needing external job schedulers.
- **Approval status:** `[APPROVED-DECISION]` — Approved by Project Owner on 08 Dec 2026 (Recommended default selected).
- **Implementation status:** Planned in `tasks.service.js`.

---

## OD-05 — Upcoming-Task Notification Threshold
- **Classification:** `[OPEN-DECISION]`
- **Why it matters:** Source requires generating a notification when *"a follow-up task is approaching its due date"*.
- **Options:**
  1. **Within 24 hours of `dueAt` (Recommended):** Tasks due within the next 24 hours (`now <= dueAt <= now + 24h` and not `Completed`) generate a deduplicated `TASK_DUE_SOON` notification for the assignee (checked on task create/update and via a lightweight periodic server check).
  2. **Within 48 hours of `dueAt`.**
- **Recommended default:** Option 1 (`TASK_DUE_SOON_HOURS=24`).
- **Consequences:** Immediate demonstration when scheduling a follow-up for today/tomorrow, with deduplication key `task-due-soon:<taskId>:<dueDateISO>` preventing spam.
- **Approval status:** `[APPROVED-DECISION]` — Approved by Project Owner on 08 Dec 2026 (Recommended default selected).
- **Implementation status:** Configurable threshold in `tasks.service.js`.

---

## OD-06 — Meaning of "Campaign Reaches Its Target"
- **Classification:** `[OPEN-DECISION]`
- **Why it matters:** Source requires a notification when *"a campaign reaches its target"*, without specifying the target metric.
- **Options:**
  1. **Target converted leads threshold (`targetConversions`, default 3) (Recommended):** Each campaign stores a configurable `targetConversions` goal (default `3`). When the count of `Converted` leads linked to the campaign's targeted companies (or campaign ID) during/for the campaign reaches `>= targetConversions`, emit a deduplicated `CAMPAIGN_TARGET_REACHED` notification to the campaign creator and Admins.
  2. **Target enquiries count.**
- **Recommended default:** Option 1.
- **Consequences:** Directly ties marketing campaigns to sales conversion outcomes and is easy to demonstrate by converting a lead for a targeted company.
- **Approval status:** `[APPROVED-DECISION]` — Approved by Project Owner on 08 Dec 2026 (Recommended default selected).
- **Implementation status:** Planned in `campaigns.service.js` & `leads.service.js`.

---

## OD-07 — KPI Formulas & Revenue Pipeline Assumptions
- **Classification:** `[OPEN-DECISION]`
- **Why it matters:** Dashboard KPIs must have exact, reproducible MongoDB formulas.
- **Recommended default:**
  - **Conversion Rate:** `(Converted Leads / Total Leads) * 100` (0% when `Total Leads === 0`), rounded to 1 decimal place.
  - **Revenue Pipeline:** Sum of `estimatedValue` across **open** leads (`status` in `['New', 'Contacted', 'Qualified', 'Proposal', 'Negotiation']`). Converted revenue is shown separately where helpful so open pipeline is not conflated with closed revenue.
  - **High-Intent Accounts:** Active (non-archived) companies with `intentScore >= 70` (`intentLevel === 'High'`).
  - **Active Campaigns:** Non-archived campaigns with `status === 'Active'`.
- **Consequences:** Matches standard B2B CRM definitions and avoids fabricated percentages. Documented in `docs/ANALYTICS_DEFINITIONS.md`.
- **Approval status:** `[APPROVED-DECISION]` — Approved by Project Owner on 08 Dec 2026 (Recommended default selected).
- **Implementation status:** Planned in `analytics.service.js`.

---

## OD-08 — Detailed Record Visibility & Assignment Scope by Role
- **Classification:** `[OPEN-DECISION]`
- **Why it matters:** Source outlines role duties; exact read/write boundaries per endpoint must be explicit.
- **Recommended default:**
  - **Admin:** Full CRUD and visibility across all modules and users.
  - **Sales Manager:** View/create/update companies and contacts; view/create/assign/update all leads and sales tasks; view sales rep users; view campaigns (read-only) and sales/global analytics.
  - **Sales Representative:** View assigned companies (plus companies linked to their assigned leads) and their activities/contacts; create/update contacts on assigned companies; view/update status/notes/follow-ups on assigned leads; create/update own or assigned tasks; view personal scoped dashboard analytics.
  - **Marketing Manager:** View companies and contacts for audience targeting; full CRUD and audience management on campaigns; read-only campaign-attributed lead metrics; manage own tasks; view marketing-scoped dashboard analytics.
- **Consequences:** Enforces real server-side least-privilege RBAC while enabling the full 4-role demonstration workflow. Documented in `docs/RBAC_MATRIX.md`.
- **Approval status:** `[APPROVED-DECISION]` — Approved by Project Owner on 08 Dec 2026 (Recommended default selected).
- **Implementation status:** Planned in `rbac.middleware.js` and module policies.

---

## OD-09 — Company Delete vs. Archive & Relationship Handling
- **Classification:** `[OPEN-DECISION]`
- **Why it matters:** Source says *"Delete or archive companies"*. Hard-deleting a company with leads, activities, and campaigns would orphan historical analytics.
- **Options:**
  1. **Soft-archive by default (`DELETE /api/companies/:id` sets `isArchived = true, archivedAt = now`) (Recommended):** Archived companies are excluded from default active listings and new campaign targeting, while preserving historical leads, activities, and campaign records. Admin can also restore archived companies.
  2. **Hard cascade delete.**
- **Recommended default:** Option 1.
- **Consequences:** Preserves referential integrity across Contacts, Leads, Activities, Tasks, and CampaignAccounts.
- **Approval status:** `[APPROVED-DECISION]` — Approved by Project Owner on 08 Dec 2026 (Recommended default selected).
- **Implementation status:** Planned in `companies.service.js`.

---

## OD-10 — Authentication Session / Token Storage & Public Registration Policy
- **Classification:** `[OPEN-DECISION]`
- **Why it matters:** Browser token storage affects XSS/CSRF posture, while Postman API testing expects easy JWT usage; public registration must never allow privilege escalation to `Admin`.
- **Options:**
  1. **`HttpOnly` Cookie (`SameSite=Lax`, `Secure` in prod) + `Authorization: Bearer` header support for API clients like Postman, and public registration restricted to `Sales Representative` role by default (Recommended):** Browser client authenticates via `HttpOnly` cookie (no token in `localStorage`!) with strict CORS origin validation and custom JSON header enforcement; Admin creates/promotes privileged roles (`Admin`, `Sales Manager`, `Marketing Manager`). Login response also returns token metadata if needed by Postman test scripts without storing it in browser `localStorage`.
  2. **`localStorage` bearer token only.**
- **Recommended default:** Option 1.
- **Consequences:** Protects browser sessions from XSS `localStorage` theft while remaining 100% testable in Postman and preventing self-assigned Admin privilege escalation.
- **Approval status:** `[APPROVED-DECISION]` — Approved by Project Owner on 08 Dec 2026 (Recommended default selected).
- **Implementation status:** Planned in `auth.controller.js` and `auth.middleware.js`.
