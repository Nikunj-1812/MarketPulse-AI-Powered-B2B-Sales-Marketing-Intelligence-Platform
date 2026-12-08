# MarketPulse — System Architecture

**Document type:** Technical architecture and engineering blueprint  
**Project:** MarketPulse — B2B Sales & Marketing Intelligence Platform  
**Architecture baseline:** MERN, modular monolith, REST APIs, MongoDB, Socket.IO  
**Status:** Proposed implementation architecture; decisions marked as recommendations or open decisions are not silently treated as source requirements.

---

## 1. Architecture goals

MarketPulse is an educational implementation of core B2B account-based marketing (ABM) and go-to-market (GTM) concepts. It is inspired by Demandbase; it is not intended to reproduce the complete commercial platform.

The architecture should:

1. Implement every required project module with clear boundaries.
2. Be maintainable: features should be isolated, readable, testable, and documented.
3. Be upgradeable: new modules and integrations should not require rewriting existing business logic.
4. Be secure by default: authentication, authorization, validation, data access, and secrets management must be enforced on the server.
5. Be scalable in a practical sequence: begin as a modular monolith and introduce infrastructure only when measured needs justify it.
6. Keep business rules in backend services rather than React components or route handlers.
7. Support reliable activity processing, explainable intent scoring, analytics, and persistent notifications.
8. Be straightforward to demonstrate and explain in a technical interview.

### 1.1 Quality attributes

| Attribute | Architectural response |
|---|---|
| Maintainability | Feature-based modules, service layer, shared infrastructure |
| Upgradeability | Stable interfaces, versioned API, adapters for external services |
| Security | Deny-by-default authorization, validation, secure sessions, audit trail recommendations |
| Reliability | Central error handling, transactions where supported, idempotent event processing |
| Performance | Query indexes, pagination, aggregation pipelines, selective caching only when needed |
| Testability | Unit, integration, API, authorization, and end-to-end tests |
| Observability | Structured logs, request IDs, health checks, error monitoring |
| Portability | Environment-based configuration, Docker-ready deployment, no machine-specific paths |
| Data integrity | Mongoose validation, unique constraints/indexes, explicit references and lifecycle rules |

---

## 2. Source requirements vs architecture recommendations

This distinction is important. The project documentation is the functional source of truth. This document adds engineering recommendations to implement it responsibly.

### 2.1 Source-mandated baseline

- **MERN:** MongoDB, Express.js, React.js, Node.js.
- Frontend: React.js, JavaScript, HTML5, CSS3, Tailwind CSS or Bootstrap, React Router, Axios or Fetch, Recharts or Chart.js.
- Backend: Node.js, Express.js, REST APIs, JWT authentication, bcrypt password hashing, Mongoose.
- Database: MongoDB Atlas or local MongoDB.
- Additional tools: Git/GitHub, Postman, Socket.IO for real-time notifications, Multer where applicable.
- Required roles: Admin, Sales Manager, Sales Representative, Marketing Manager.
- Required modules: authentication/user management, companies, contacts/leads, website activity tracking, intent scoring, campaigns, analytics, tasks/notifications.
- Required collections: Users, Companies, Contacts, Leads, Activities, Campaigns, CampaignAccounts, Tasks, Notifications.
- Dashboard data must come from database-backed APIs. Relevant analytics should use MongoDB aggregation pipelines.
- The demo website tracks Home, Product, Pricing, About, Contact and brochure-download activity.
- The project must not implement commercial-grade anonymous visitor identification or IP-based company enrichment.
- AI capabilities are advanced extensions, not blockers for the core implementation.

### 2.2 Recommended engineering choices

These are proposed to achieve maintainability, upgradeability, and stronger security:

- Use a **modular monolith**, not microservices, for the initial release.
- Use a feature/module-based backend and frontend structure.
- Keep controllers thin; put business rules in services.
- Use DTO/request validation at API boundaries.
- Use a centralized API error format and request correlation IDs.
- Prefer secure, HttpOnly cookie handling for browser authentication, with an explicit CSRF strategy. If the implementation instead sends bearer access tokens, define a safe token-storage strategy and do not casually store long-lived tokens in `localStorage`.
- Add refresh-token rotation/revocation only if the team chooses that session model.
- Use soft deletion/archive for business records where history matters.
- Add audit logging for sensitive changes.
- Use an outbox/retry pattern only if notification/event delivery reliability requires it; do not build it prematurely.
- Add Redis, queues, container orchestration, or microservices only when there is a demonstrated need.
- Keep the app single-workspace initially unless multi-tenant SaaS behavior is explicitly approved.

---

## 3. High-level architecture

```mermaid
flowchart TB
    U[Application Users]
    D[Demo Jewellery ERP Website]
    FE[React Web Application]
    TRACK[Demo Website Tracking Client]
    API[Express REST API]
    AUTH[Authentication and Authorization]
    MOD[Feature Modules]
    DB[(MongoDB)]
    SOCKET[Socket.IO Gateway]
    JOB[Scheduled / Background Tasks]
    EXT[Optional External Services]

    U --> FE
    D --> TRACK
    FE -->|HTTPS /api/v1| API
    TRACK -->|HTTPS event ingestion| API
    FE <-->|Authenticated realtime channel| SOCKET
    API --> AUTH
    AUTH --> MOD
    MOD <--> DB
    MOD --> SOCKET
    JOB <--> DB
    MOD -. adapter interface .-> EXT
```

### 3.1 Runtime components

| Component | Responsibility |
|---|---|
| React application | Screens, navigation, forms, tables, charts, client-side interaction |
| Demo website | Fictional jewellery ERP marketing site and explicit demo visitor association |
| Tracking client | Sends approved page and interaction events to the backend |
| Express API | Request routing, validation, authentication, authorization, response handling |
| Feature modules | Business use cases for users, companies, leads, activities, intent, campaigns, tasks, analytics |
| MongoDB | Persistent application records |
| Socket.IO gateway | Authenticated, user-specific real-time notification delivery |
| Background task runner | Optional scheduled reminders and retryable asynchronous work |
| External adapters | Optional email, AI, file storage, or analytics integrations; not required for core |

### 3.2 Request lifecycle

1. Client sends an HTTPS request to `/api/v1/...`.
2. Request ID, security headers, CORS policy, and rate limits are applied.
3. Authentication middleware verifies the session/access token.
4. Authorization middleware checks role and resource-level access.
5. Request schema validates params, query, and body.
6. Controller calls the relevant application service.
7. Service enforces business rules and uses repositories/models.
8. MongoDB persists or reads the data.
9. The service returns a result; controller formats the response.
10. Central error middleware handles failures consistently.
11. Relevant notification events are persisted and then emitted to authorized Socket.IO rooms.

Never trust a frontend role check, submitted `userId`, company ID, intent score, or assignment field as proof of permission.

---

## 4. Architectural style: modular monolith

### 4.1 Why a modular monolith

A modular monolith provides clear internal boundaries while keeping deployment, debugging, and local development manageable. It is appropriate for the current project size and team context.

Do not start with microservices. They introduce distributed authentication, network failures, deployment complexity, data consistency problems, and operational overhead before the project has a need for them.

### 4.2 Module boundaries

| Module | Owns | Main interactions |
|---|---|---|
| Auth | Login, logout, password change, session lifecycle | Users, authorization |
| Users | User profile, role and account administration | Auth, assignments |
| Companies | Company/account records and account ownership | Contacts, leads, activities, campaigns |
| Contacts | People associated with companies | Companies, leads |
| Leads | Sales opportunities, stages, assignment, notes | Companies, contacts, tasks, notifications |
| Activities | Demo website events and activity timeline | Companies, intent engine |
| Intent | Score rules, score calculation, classification, breakdown | Activities, companies, notifications |
| Campaigns | Campaign definitions and target account membership | Companies, contacts, leads, analytics |
| Tasks | Follow-up tasks, assignments, due dates | Users, companies, leads, notifications |
| Notifications | Persistent notification records and realtime delivery | All modules |
| Analytics | Aggregated dashboard metrics and reports | Read-only queries across modules |
| Files (optional) | Brochure or attachment metadata and upload policy | Campaigns, contacts, leads |

**Boundary rule:** a module should not directly modify another module's collections from arbitrary controllers. Cross-module work should use an explicit service interface or a clearly named application use case.

### 4.3 Dependency direction

```mermaid
flowchart TD
    ROUTES[Routes] --> MW[Middleware]
    ROUTES --> CTRL[Controllers]
    CTRL --> SVC[Application Services]
    SVC --> DOMAIN[Domain Rules]
    SVC --> REPO[Repositories / Mongoose Models]
    REPO --> DB[(MongoDB)]
    SVC --> EVENTS[Internal Domain Events]
    EVENTS --> NOTIFY[Notification Service]
    EVENTS --> INTENT[Intent Service]
    ANALYTICS[Analytics Queries] --> REPO
```

- Routes know about middleware and controllers.
- Controllers know about services, not database implementation details.
- Services own use-case orchestration and business rules.
- Repositories/models encapsulate persistence queries.
- Shared utilities must not become a dumping ground for business logic.
- Analytics is read-oriented and must enforce the same data-access scope as normal APIs.

---

## 5. Recommended repository structure

The following is a proposed structure. It keeps the required React + Express + MongoDB stack and JavaScript baseline. It is not a requirement to use TypeScript or a different framework.

```text
marketpulse/
├── client/
│   ├── public/
│   ├── src/
│   │   ├── app/
│   │   │   ├── router/
│   │   │   ├── providers/
│   │   │   └── layouts/
│   │   ├── assets/
│   │   ├── components/
│   │   │   ├── ui/
│   │   │   └── shared/
│   │   ├── features/
│   │   │   ├── auth/
│   │   │   ├── dashboard/
│   │   │   ├── companies/
│   │   │   ├── contacts/
│   │   │   ├── leads/
│   │   │   ├── activities/
│   │   │   ├── campaigns/
│   │   │   ├── tasks/
│   │   │   ├── notifications/
│   │   │   └── users/
│   │   ├── hooks/
│   │   ├── lib/
│   │   ├── services/
│   │   ├── styles/
│   │   ├── utils/
│   │   └── main.jsx
│   ├── .env.example
│   └── package.json
├── server/
│   ├── src/
│   │   ├── config/
│   │   ├── database/
│   │   ├── middleware/
│   │   ├── modules/
│   │   │   ├── auth/
│   │   │   ├── users/
│   │   │   ├── companies/
│   │   │   ├── contacts/
│   │   │   ├── leads/
│   │   │   ├── activities/
│   │   │   ├── intent/
│   │   │   ├── campaigns/
│   │   │   ├── tasks/
│   │   │   ├── notifications/
│   │   │   └── analytics/
│   │   ├── integrations/
│   │   ├── jobs/
│   │   ├── events/
│   │   ├── sockets/
│   │   ├── shared/
│   │   │   ├── errors/
│   │   │   ├── logger/
│   │   │   ├── validation/
│   │   │   └── utils/
│   │   ├── app.js
│   │   └── server.js
│   ├── tests/
│   │   ├── unit/
│   │   ├── integration/
│   │   └── security/
│   ├── .env.example
│   └── package.json
├── demo-website/
│   ├── src/
│   └── README.md
├── docs/
│   ├── architecture.md
│   ├── api/
│   ├── database/
│   ├── decisions/
│   └── runbooks/
├── postman/
├── scripts/
├── .gitignore
├── README.md
└── package.json
```

### 5.1 Standard backend module layout

```text
modules/companies/
├── company.routes.js
├── company.controller.js
├── company.service.js
├── company.repository.js
├── company.model.js
├── company.validation.js
├── company.policy.js
├── company.constants.js
└── company.test.js
```

Not every small module needs every file on day one. Add files when a real responsibility exists. Avoid giant `controllers.js`, `utils.js`, or `helpers.js` files containing unrelated functionality.

### 5.2 Frontend feature layout

```text
features/companies/
├── api/
│   └── company.api.js
├── components/
├── hooks/
├── pages/
├── schemas/
├── utils/
└── index.js
```

The frontend may hide or disable controls based on role for usability, but backend authorization remains authoritative.

---

## 6. Data architecture

### 6.1 Required collections

The source requires the following collections:

| Collection | Purpose | Key relationships |
|---|---|---|
| Users | Application users and roles | Leads, tasks, campaigns, notifications |
| Companies | Target business accounts | Contacts, leads, activities, campaign accounts |
| Contacts | People associated with companies | Company, leads |
| Leads | Sales opportunities | Company, optional contact, assigned user, tasks |
| Activities | Website activity records | Company or approved demo visitor/session association |
| Campaigns | Marketing campaign definitions | Creator, campaign accounts |
| CampaignAccounts | Companies associated with campaigns | Campaign, company |
| Tasks | Follow-up work | Assignee, creator, optional company/lead |
| Notifications | Persistent user notifications | Recipient, optional related entity |

### 6.2 Relationship overview

```mermaid
erDiagram
    USERS ||--o{ LEADS : assigned_to
    USERS ||--o{ TASKS : assigned_to
    USERS ||--o{ NOTIFICATIONS : receives
    USERS ||--o{ CAMPAIGNS : creates
    COMPANIES ||--o{ CONTACTS : has
    COMPANIES ||--o{ LEADS : generates
    CONTACTS o|--o{ LEADS : associated_with
    COMPANIES ||--o{ ACTIVITIES : has
    CAMPAIGNS ||--o{ CAMPAIGN_ACCOUNTS : targets
    COMPANIES ||--o{ CAMPAIGN_ACCOUNTS : included_in
    LEADS o|--o{ TASKS : follow_up
    COMPANIES o|--o{ TASKS : related_to
```

### 6.3 Data modelling rules

- Use MongoDB ObjectId references for relationships that need independent lifecycle and querying.
- Embed only small, bounded data that is normally read and updated with its parent.
- Add timestamps (`createdAt`, `updatedAt`) to business records.
- Validate required fields and allowed enum values in Mongoose and at the request boundary.
- Normalize email values for consistent lookup; define uniqueness rules deliberately.
- Add indexes based on real query patterns, not on every field.
- Use compound indexes for common combinations such as assignment + status + due date.
- Paginate list endpoints; do not return an unbounded collection.
- Avoid storing derived values in multiple places unless there is a defined synchronization rule.
- Define deletion/archive behavior before implementation. Preserve activity and audit history when deleting a parent would otherwise destroy business context.
- Use MongoDB transactions for multi-document operations where the deployment topology supports them and atomic consistency is required. Do not assume every local MongoDB setup supports transactions.
- Store money/revenue using a consistent numeric representation and currency convention; do not mix formatted strings with numeric values.

### 6.4 Suggested model fields

These are implementation recommendations that complement the source fields.

**User**
- `name`, `email`, `passwordHash`, `role`, `status`
- optional profile fields
- `lastLoginAt`
- timestamps

**Company**
- `name`, `website`, `industry`, `location`
- `employeeCount`, `annualRevenue`, `currency`
- `size`, `status`
- `intentScore`, `intentLevel`, `intentUpdatedAt`
- `createdBy`, optional `ownerId`
- timestamps, optional `archivedAt`

**Contact**
- `firstName`, `lastName`, `email`, `phone`, `designation`
- `companyId`
- timestamps

**Lead**
- `companyId`, optional `contactId`
- `assignedTo`, `createdBy`
- `status`, `notes`, optional `estimatedValue`, `currency`
- `followUpAt`, `convertedAt`, `lostReason`
- timestamps

**Activity**
- `companyId` when explicitly associated
- `visitorId` / `sessionId` for the demo association mechanism
- `eventType`, `page`, `occurredAt`, `metadata`
- `idempotencyKey` or unique event identifier
- timestamps where useful

**Campaign**
- `name`, `description`, `targetIndustry`, `targetLocation`
- `minimumIntentScore`, optional target size criteria
- `startDate`, `endDate`, `status`, `createdBy`
- timestamps

**CampaignAccount**
- `campaignId`, `companyId`
- membership metadata such as `addedAt`, `source`
- unique compound index on `{ campaignId, companyId }`

**Task**
- `title`, `description`, `assignedTo`, `createdBy`
- optional `companyId`, optional `leadId`
- `dueAt`, `status`, `completedAt`
- timestamps

**Notification**
- `recipientId`, `type`, `title`, `message`
- `relatedEntityType`, `relatedEntityId`
- `readAt`, `createdAt`
- optional deduplication key

### 6.5 Index strategy (initial candidates)

Validate these against actual queries and explain plans before treating them as final.

| Collection | Candidate index |
|---|---|
| Users | unique normalized `email`; `role` + `status` |
| Companies | `name` (search strategy dependent); `industry`; `location`; `size`; `status`; `intentScore`; `annualRevenue` |
| Contacts | `companyId`; normalized `email` (uniqueness policy to decide) |
| Leads | `status`; `assignedTo` + `status`; `companyId`; `followUpAt` |
| Activities | `companyId` + `occurredAt`; `sessionId`; unique event/idempotency key |
| Campaigns | `status`; `startDate` + `endDate` |
| CampaignAccounts | unique `campaignId` + `companyId`; `companyId` |
| Tasks | `assignedTo` + `status` + `dueAt`; `leadId`; `companyId` |
| Notifications | `recipientId` + `createdAt`; `recipientId` + `readAt` |

Do not add a TTL index to activities, sessions, or audit records until the retention policy is explicitly defined.

---

## 7. API architecture

### 7.1 API conventions

- Base path: `/api/v1`.
- Use nouns and resource-oriented routes.
- Use correct HTTP methods and status codes.
- Validate all `params`, `query`, and `body` inputs.
- Use a consistent JSON response envelope.
- Use cursor or page-based pagination consistently; document the selected convention.
- Allowlist sortable and filterable fields. Never pass raw user-provided MongoDB operators or sort objects directly into queries.
- Keep API contracts documented and tested in Postman.
- Avoid breaking changes within a version. Introduce `/api/v2` only when a breaking contract change is necessary.

Example success response:

```json
{
  "success": true,
  "data": {
    "id": "resource-id"
  },
  "meta": {
    "requestId": "request-id"
  }
}
```

Example error response:

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "The request contains invalid fields.",
    "details": [
      {
        "field": "name",
        "message": "Name is required."
      }
    ]
  },
  "meta": {
    "requestId": "request-id"
  }
}
```

Never return stack traces, database errors, secrets, or internal implementation details to clients.

### 7.2 API route map

This expands the source document's initial endpoint list into a consistent resource structure. Implement only the routes needed by the agreed feature scope.

| Area | Example routes |
|---|---|
| Auth | `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`, `POST /auth/change-password` |
| Users | `GET /users`, `GET /users/:id`, `PATCH /users/:id`, `PATCH /users/:id/status`, `PATCH /users/:id/role` |
| Companies | `GET /companies`, `POST /companies`, `GET /companies/:id`, `PATCH /companies/:id`, `DELETE /companies/:id` or archive |
| Contacts | `GET /contacts`, `POST /contacts`, `GET /contacts/:id`, `PATCH /contacts/:id`, `DELETE /contacts/:id` |
| Leads | `GET /leads`, `POST /leads`, `GET /leads/:id`, `PATCH /leads/:id`, `PATCH /leads/:id/assignment`, `PATCH /leads/:id/status` |
| Activities | `GET /activities`, `POST /activities` (controlled ingestion) |
| Intent | `GET /companies/:id/intent`, optional administrative recalculation endpoint |
| Campaigns | `GET /campaigns`, `POST /campaigns`, `GET /campaigns/:id`, `PATCH /campaigns/:id`, archive/delete, target-account endpoints |
| Tasks | `GET /tasks`, `POST /tasks`, `GET /tasks/:id`, `PATCH /tasks/:id`, `PATCH /tasks/:id/status` |
| Notifications | `GET /notifications`, `PATCH /notifications/:id/read`, `PATCH /notifications/read-all` |
| Analytics | `GET /analytics/dashboard`, plus scoped report endpoints as required |
| Health | `GET /health/live`, `GET /health/ready` |

### 7.3 List endpoint contract

A list endpoint should support a predictable set of query parameters, for example:

`GET /api/v1/companies?page=1&limit=20&industry=jewellery&size=Medium&sortBy=intentScore&sortOrder=desc`

Rules:
- Enforce a maximum page size.
- Validate page, limit, sort field, and sort direction.
- Build MongoDB filters from an allowlist.
- Scope records according to the authenticated user's permissions.
- Return pagination metadata.
- Do not expose password hashes or internal-only fields.

---

## 8. Authentication and authorization

Security is not a UI feature. It must be enforced by Express middleware and service-level resource checks.

### 8.1 Authentication flow

```mermaid
sequenceDiagram
    participant Browser
    participant API as Express API
    participant Auth as Auth Service
    participant DB as MongoDB

    Browser->>API: POST /auth/login
    API->>Auth: Validate credentials
    Auth->>DB: Find active user
    DB-->>Auth: User + password hash
    Auth->>Auth: bcrypt compare
    Auth->>Auth: Create authenticated session/token
    Auth-->>API: Auth result
    API-->>Browser: Secure session response
    Browser->>API: Request protected resource
    API->>Auth: Verify session/token
    Auth-->>API: Authenticated principal
    API->>API: Check role + resource access
    API-->>Browser: Authorized response
```

### 8.2 Password security

- Hash passwords with bcrypt as required by the project.
- Never store or log plaintext passwords.
- Never return `passwordHash` from any API.
- Enforce reasonable password length and strength rules.
- Rate-limit login and password-change endpoints.
- Use generic login failure messages to reduce account enumeration.
- Revoke active sessions when password changes or an account is disabled, if session management is implemented.

### 8.3 JWT/session handling

The project requires JWT authentication. The precise token lifecycle is an architecture decision to record before implementation.

Recommended browser approach:
- Short-lived access credential.
- If using cookies, mark them `HttpOnly`, `Secure` in production, and an appropriate `SameSite` value.
- Implement CSRF protection when cookie authentication and cross-site request conditions require it.
- Restrict credentialed CORS to exact trusted origins.
- If refresh tokens are used, rotate them, detect reuse, and support revocation.
- Never place long-lived refresh tokens in browser local storage.
- Keep signing secrets outside source control and rotate them through deployment configuration.

Alternative bearer-token approach is possible, but token storage, XSS exposure, expiration, refresh, and revocation must be explicitly designed. Do not combine cookie and bearer approaches casually.

### 8.4 Role-based access control

The source roles are fixed. The following is a recommended starting permission matrix; refine it against the final business workflow.

| Capability | Admin | Sales Manager | Sales Representative | Marketing Manager |
|---|---:|---:|---:|---:|
| Manage users and roles | Yes | Manage sales reps only, if approved | No | No |
| View all companies | Yes | Yes | Assigned companies | Yes, for campaign targeting |
| Create/update companies | Yes | Yes, within policy | Limited to assigned scope, if approved | No by default |
| Manage contacts | Yes | Yes | Assigned accounts | View eligible campaign contacts |
| View all leads | Yes | Team scope | Assigned leads | Campaign-related reporting only |
| Assign leads | Yes | Yes | No | No |
| Update lead status/notes | Yes | Yes | Assigned leads | No |
| Create/manage campaigns | Yes | View/report by policy | No | Yes |
| Manage tasks | Yes | Team scope | Own/assigned tasks | Campaign tasks only if approved |
| View analytics | Global | Sales scope | Own performance | Marketing scope |
| Manage system settings | Yes | No | No | No |

**Important:** This matrix is a proposed policy, not a verbatim permission matrix from the project brief. The source gives role responsibilities but does not define every action or record scope.

### 8.5 Authorization rules

- Deny by default.
- Authenticate before protected operations.
- Check both role and resource ownership/assignment.
- A Sales Representative must not access another representative's lead by changing an ID in the URL.
- A Sales Manager's team scope must be enforced server-side.
- Marketing users must not gain sales-write permissions merely because they can view campaign-related accounts.
- Never accept role, owner, assignee, creator, or tenant scope from an untrusted client without server-side validation.
- Re-check authorization inside sensitive service operations, not only in React route guards.

---

## 9. Activity tracking and intent scoring

### 9.1 Demo visitor tracking boundary

The project brief explicitly permits simulated company identities or association through a demonstration form. It does not require commercial-grade anonymous identity resolution or IP-based company enrichment.

Recommended safe flow:
1. Visitor opens the fictional jewellery ERP demo website.
2. Demo website establishes a random session/visitor identifier.
3. For the educational demo, visitor may select or submit a demo company association through a clear form.
4. Tracking client sends a constrained event payload.
5. Backend validates allowed event type, page, metadata size, session format, and rate limits.
6. Backend associates the event only with an explicitly approved demo company/session.
7. Activity is persisted and processed by the intent service.

Do not infer a real company from an IP address. Do not collect unnecessary personal data. Do not trust a client-supplied company ID without checking the demo association mechanism.

### 9.2 Event ingestion

Use a stable event contract:

```json
{
  "eventId": "client-generated-unique-id",
  "sessionId": "demo-session-id",
  "eventType": "PRICING_VIEW",
  "page": "/pricing",
  "occurredAt": "2026-12-03T10:00:00.000Z",
  "metadata": {}
}
```

Backend requirements:
- Allowlist event types and pages.
- Enforce payload size limits.
- Apply rate limiting.
- Validate timestamp range and normalize server-side receipt time.
- Use `eventId` or an idempotency key to prevent duplicate processing.
- Do not accept arbitrary MongoDB query fragments in metadata.
- Keep personally identifying data out of metadata unless specifically required and approved.

### 9.3 Initial scoring rules

The project source defines:

| Activity | Score |
|---|---:|
| Homepage visit | +5 |
| Product page visit | +10 |
| Pricing page visit | +20 |
| Brochure download | +15 |
| Contact form submission | +30 |
| Repeated website visit | +10 |

Classification:

| Score | Intent level |
|---:|---|
| 0–39 | Low |
| 40–69 | Medium |
| 70–100 | High |

The final score is normalized to a maximum of 100. Calculation is backend-owned and must prevent accidental duplicate event processing.

### 9.4 Scoring design

- Keep score weights in one versioned configuration/rule definition, not scattered across controllers.
- Process each eligible activity once.
- Persist enough information to explain the score breakdown.
- Update the company score through the intent service.
- Emit a high-intent notification only when the agreed threshold/transition condition is met.
- Make recalculation deterministic from the persisted eligible events and active scoring rule version.

**Open decisions requiring product-owner approval:**
- What qualifies as a repeated visit?
- What time window is used?
- Is the +10 repeated-visit bonus awarded once per session, per day, or under another cap?
- Which events are eligible for repeated-visit scoring?
- Does score recalculate from all historical events or a defined lookback period?
- Should score decreases be possible when events expire or are invalidated?
- Should a notification fire whenever a score crosses into High, or only once per company?

Do not invent these rules in implementation. Record the selected policy in an Architecture Decision Record (ADR).

---

## 10. Campaign architecture

- Campaign definition and campaign membership are separate concepts.
- `Campaigns` stores campaign configuration and lifecycle.
- `CampaignAccounts` stores company membership and prevents duplicate company membership within the same campaign.
- Campaign targeting uses validated criteria: industry, location, minimum intent score, and approved company-size filters.
- Target selection must be performed on the backend.
- Campaign metrics must be calculated from persisted campaign, account, contact, enquiry, and lead records.
- Simulated engagement must be visibly labelled as simulated; do not imply real email delivery or ad-platform execution.
- Campaign audience membership can be dynamic or snapshot-based. This is an open product decision; choose and document one before implementing membership behavior.

### 10.1 Campaign lifecycle

```mermaid
stateDiagram-v2
    [*] --> Draft
    Draft --> Active: Activate
    Active --> Completed: End date / complete
    Draft --> Archived: Archive
    Active --> Archived: Archive
    Completed --> Archived: Archive
```

The exact allowed transitions and whether completed campaigns can be reactivated should be defined in campaign policy.

---

## 11. Analytics architecture

Analytics must use actual MongoDB records and enforce user access scope.

### 11.1 Required metrics

- Total companies.
- Total contacts.
- Total leads.
- High-intent accounts.
- Active campaigns.
- Converted leads.
- Conversion rate.
- Revenue pipeline.

Required charts:
- Leads by status.
- Companies by industry.
- Monthly lead generation.
- Campaign performance.
- High-intent companies.
- Sales representative performance.

### 11.2 Query design

- Use MongoDB aggregation pipelines for grouped counts, date buckets, conversion metrics, and campaign summaries.
- Apply authorization filters before grouping.
- Use UTC timestamps in storage and convert to user locale in the frontend.
- Define date range and timezone behavior consistently.
- Avoid N+1 queries in dashboard composition.
- Cache only after measuring slow queries and defining invalidation rules.
- Add indexes to support actual aggregation match/sort stages.

### 11.3 KPI definitions to finalize

The source names the KPIs but does not fully define every formula. Confirm:
- Conversion rate denominator: all leads created, qualified leads, or closed leads?
- Revenue pipeline: sum of estimated values for which lead stages?
- Active campaign: status equals Active, or also date-window constrained?
- Monthly lead generation: created date in UTC or reporting timezone?
- Sales representative performance: assigned leads, converted leads, conversion rate, revenue, or a combination?

Do not hardcode dashboard values or silently choose conflicting definitions.

---

## 12. Tasks and notification architecture

### 12.1 Task status

The source lists Pending, In Progress, Completed, and Overdue.

Recommended rule: store user-controlled workflow states (`Pending`, `In Progress`, `Completed`) and derive `Overdue` from `dueAt < now` when not completed. If the product owner chooses to persist Overdue, define the scheduled transition and recovery behavior.

### 12.2 Notification flow

```mermaid
sequenceDiagram
    participant S as Business Service
    participant DB as MongoDB
    participant N as Notification Service
    participant WS as Socket.IO
    participant B as User Browser

    S->>DB: Commit business change
    S->>N: Request notification
    N->>DB: Persist notification
    N->>WS: Emit to authenticated recipient room
    WS-->>B: New notification event
    B->>S: Fetch notification history/read state
```

- Persist notification before emitting it.
- Authenticate Socket.IO handshakes using the same trusted session/token model.
- Join users only to server-derived rooms such as `user:<authenticatedUserId>`.
- Never let a client choose another user's room.
- Store notification records so reconnecting clients can retrieve history.
- Deduplicate events using a stable notification key where appropriate.
- Treat realtime delivery as a convenience; MongoDB is the source of truth.
- Reconnect behavior should refresh unread counts and notification history.

Required notification triggers:
- High-intent company identified.
- Lead assigned.
- Follow-up task approaching due date.
- Lead status changed.
- Campaign reaches its target.

**Open decisions:** upcoming-task reminder threshold, campaign target definition, and notification deduplication policy.

---

## 13. Security architecture

Security requirements apply to every module, API, background job, and realtime connection.

### 13.1 Application security checklist

**Transport and browser**
- HTTPS in deployed environments.
- Security headers (for example, Helmet).
- Strict CORS allowlist; no wildcard origin with credentials.
- Secure cookie settings if cookie authentication is used.
- CSRF controls appropriate to the chosen authentication mechanism.
- Content Security Policy planned and tested with the frontend's actual assets.
- Avoid rendering untrusted HTML; sanitize any feature that genuinely requires rich text.

**Authentication**
- bcrypt password hashing.
- Rate limiting and brute-force protection on login and password endpoints.
- Safe session/token expiration and revocation strategy.
- Account disablement must block future authentication.
- No secrets or password hashes in API responses or logs.

**Authorization**
- Server-side role checks.
- Resource ownership/assignment checks.
- Deny-by-default policies.
- Protect Socket.IO rooms and events.
- Test horizontal privilege escalation (changing another record's ID).
- Protect mass assignment: accept only fields allowed for the current role/use case.

**Input and database**
- Validate all request data using schemas.
- Enforce body size limits.
- Allowlist sort/filter fields.
- Prevent NoSQL injection; never pass raw client objects into MongoDB filters.
- Escape/handle search strings appropriately.
- Validate ObjectId and reject malformed identifiers.
- Use Mongoose schema validation and database indexes/constraints.
- Avoid unsafe regular expressions from user input.

**Files**
- Use Multer only where file upload is required.
- Allowlist file types and extensions; do not trust MIME type alone.
- Enforce file size limits.
- Generate server-side filenames.
- Store uploads outside executable/public application paths or use controlled object storage.
- Do not allow uploaded files to execute.
- Scan files where feasible for a production deployment.
- Never expose private files through predictable public paths.

**Secrets and operations**
- `.env` files are local only and ignored by Git.
- Commit `.env.example` with placeholder values only.
- Use deployment secret management for production.
- Rotate compromised credentials.
- Keep dependencies patched and review security advisories.
- Use least-privilege database credentials.
- Restrict database network access.
- Back up data and periodically test restore.
- Do not log passwords, tokens, cookies, private contact details, or raw sensitive payloads.

### 13.2 Security event logging

Recommended audit events:
- Login success/failure (without credentials).
- Password change.
- User creation, deactivation, role change.
- Company/lead assignment changes.
- Lead stage changes.
- Campaign activation/archive.
- Sensitive record deletion/archive.
- Administrative setting changes.

Audit records should capture actor, action, target type/id, timestamp, request ID, and a minimal before/after summary where appropriate. Avoid copying secrets or unnecessary personal data into audit logs.

### 13.3 Privacy and demo data

- Use fictional/demo company and contact data in screenshots and public demonstrations.
- Collect only the data required for the project workflow.
- Clearly label simulated visitor tracking and simulated campaign engagement.
- Define retention and deletion behavior before collecting real personal information.
- Do not claim that the educational tracking mechanism identifies real anonymous companies.

---

## 14. Reliability, performance, and scalability

### 14.1 Initial performance practices

- Add indexes based on query patterns.
- Paginate all potentially large lists.
- Use projections to return only required fields.
- Use aggregation pipelines for reporting.
- Avoid synchronous heavy work in HTTP request handlers.
- Keep request payloads bounded.
- Add database connection pooling defaults appropriate to the deployment.
- Use compression only after checking its effect on CPU and payload size.
- Set timeouts for external integrations.
- Make event processing idempotent.

### 14.2 Growth path

| Stage | Architecture | Add when |
|---|---|---|
| 1 — Project MVP | Single React app, one Express API, MongoDB, Socket.IO | Initial development |
| 2 — Stable deployment | Separate frontend/API deployments, structured logs, health checks, CI checks, backups | First shared demo / public deployment |
| 3 — Higher workload | Background worker, queue, Redis cache, improved observability | Measured API latency, event volume, or job backlog |
| 4 — Larger product | Split independently scaling modules/services, dedicated analytics pipeline | Independent release/scaling needs justify distributed complexity |

Do not add Redis, Kafka, Kubernetes, or microservices just to make the architecture diagram look enterprise-grade. Upgrade based on measurable bottlenecks and operational needs.

### 14.3 Caching policy

- Start without a distributed cache unless performance measurements justify one.
- Cache only data with a defined freshness requirement.
- Define invalidation for company intent scores, campaign metrics, and dashboard summaries.
- Never use cache as the only source of truth for permissions or critical business state.
- Do not cache sensitive user-specific data under shared keys.

### 14.4 Background jobs

Potential jobs:
- Upcoming task reminders.
- Retry failed notification delivery.
- Campaign completion checks.
- Scheduled cleanup after an approved retention policy.

For the initial build, a small scheduled job may be sufficient. If jobs become critical or need retries/concurrency, introduce a durable queue and worker process. Jobs must be idempotent.

---

## 15. Error handling and observability

### 15.1 Error categories

Use stable error codes such as:
- `VALIDATION_ERROR`
- `UNAUTHENTICATED`
- `FORBIDDEN`
- `NOT_FOUND`
- `CONFLICT`
- `RATE_LIMITED`
- `INTERNAL_ERROR`

Map errors to appropriate HTTP status codes. Do not leak internal stack traces in production responses.

### 15.2 Logging

Recommended structured log fields:
- timestamp
- severity
- requestId
- route/method
- response status
- duration
- authenticated user ID where appropriate
- error code

Redact credentials, tokens, cookies, and sensitive personal data.

### 15.3 Health checks

- Liveness endpoint: process is running.
- Readiness endpoint: required dependencies such as MongoDB are reachable.
- Health endpoints must not expose environment variables, connection strings, or detailed infrastructure secrets.

---

## 16. Testing strategy

Testing is part of the architecture, not a final optional activity.

| Test layer | What to verify |
|---|---|
| Unit | Scoring rules, lead transitions, campaign criteria, permission policies, KPI calculations |
| Integration | Services + Mongoose + MongoDB behavior |
| API | Request validation, response contracts, status codes, pagination |
| Authorization | Each role, ownership boundaries, forbidden operations |
| Security | NoSQL injection attempts, mass assignment, rate limits, token/session handling, CORS/CSRF configuration |
| Realtime | Authenticated socket connection, correct recipient room, reconnect and history behavior |
| End-to-end | Login → create company → add contact → create lead → record activity → intent score → campaign → task → notification → analytics |
| Regression | Previously working modules after every meaningful change |

Minimum source-required scenarios include registration/login validation, unauthorized API access, role permissions, company CRUD, contact/lead management, activity recording, intent calculation, campaign filtering, analytics, task completion, and notification generation.

Every bug fix should add a regression test where practical.

---

## 17. Deployment and environment configuration

### 17.1 Environment separation

Maintain separate development, test, staging/demo, and production configurations where the deployment supports them.

Example variable names (placeholders only):

```dotenv
NODE_ENV=development
PORT=5000
CLIENT_ORIGIN=http://localhost:5173
MONGODB_URI=
JWT_ACCESS_SECRET=
JWT_REFRESH_SECRET=
COOKIE_SECRET=
LOG_LEVEL=debug
```

Only include variables actually used by the implementation. Do not commit real values. Keep client-exposed environment variables free of secrets.

### 17.2 Deployment topology

Initial deployment can use:
- React static frontend hosting.
- Node/Express API hosting.
- MongoDB Atlas.
- HTTPS and configured CORS.
- Socket.IO-compatible hosting/proxy configuration.
- Separate environment variables for each deployment environment.

Before selecting a hosting provider, verify its current support for persistent WebSocket connections, deployment sleep behavior, environment variables, logs, and database networking.

### 17.3 CI/CD recommendations

A practical GitHub workflow should run:
1. Install dependencies using the lockfile.
2. Lint/format checks if configured.
3. Frontend build.
4. Backend tests.
5. Security/dependency checks.
6. Deploy only after required checks pass.

Use protected branches and review changes before merging. Never deploy a build that has not passed the agreed checks.

---

## 18. Upgrade and extension strategy

The architecture should support future features without allowing them to destabilize the core.

### 18.1 Extension points

- **AI account summary:** call an AI provider through a backend adapter; never expose provider keys in React.
- **AI sales assistant:** provide only authorized, minimized context; enforce permissions before retrieval.
- **Natural-language company search:** convert natural language into a validated filter schema; never execute LLM-generated MongoDB queries.
- **Advanced intent scoring:** add new versioned scoring rules while preserving score explainability.
- **AI campaign generator:** generate draft content; require human review before activation.
- **Email delivery:** add a provider adapter and delivery status model only when approved.
- **External CRM/ads integrations:** isolate each provider behind an integration adapter.

### 18.2 Backward compatibility

- Version public APIs.
- Keep database migrations/backfills documented.
- Add new fields compatibly where possible.
- Avoid renaming/removing persisted fields without a migration plan.
- Keep feature flags for risky unfinished functionality if needed.
- Maintain tests for old workflows before introducing new modules.

### 18.3 Multi-tenancy — explicit future decision

The source project does not specify multiple customer workspaces or tenant isolation. Do not silently add multi-tenancy to the first implementation.

If MarketPulse later becomes a true multi-tenant SaaS product, it will need:
- Tenant/workspace identity and membership model.
- Tenant-scoped indexes and unique constraints.
- Tenant scope enforced in every repository/query and background job.
- Tenant-aware authorization and Socket.IO rooms.
- Isolation tests proving one tenant cannot read or mutate another tenant's data.
- Tenant-aware audit, analytics, files, exports, and backups.

This is a substantial security and data-model change and must be approved before implementation.

---

## 19. Architecture decisions to record (ADRs)

Create short records in `docs/decisions/` using `ADR-0001-title.md`.

| Decision | Current recommendation | Status |
|---|---|---|
| Architecture style | Modular monolith | Recommended |
| Primary stack | MERN + JavaScript | Source-mandated |
| API style | REST, versioned `/api/v1` | Source requires REST; versioning recommended |
| Authentication lifecycle | JWT with documented secure browser storage/session strategy | Open implementation decision |
| Password hashing | bcrypt | Source-mandated |
| Authorization | RBAC + resource-level access checks | RBAC source-mandated; detailed matrix to approve |
| Database | MongoDB + Mongoose | Source-mandated |
| Realtime | Socket.IO, persisted notifications | Source-mandated |
| Intent repeat rule | Define time window and cap before coding | Open |
| Campaign audience | Dynamic vs snapshot membership | Open |
| Overdue tasks | Derive from due date unless product owner requests persisted state | Recommended |
| Multi-tenancy | Not in initial scope | Explicitly not assumed |
| Cache/queue | Add only after measured need | Recommended |
| AI integrations | Later, through backend adapters | Optional source extension |

---

## 20. Implementation sequence

Build in dependency order; do not implement every module simultaneously.

### Phase 0 — Architecture and foundations
- Confirm open decisions that affect schema or security.
- Create repository and folder structure.
- Configure linting, environment validation, logging, error handling.
- Establish MongoDB connection and health checks.
- Create API response and validation conventions.
- Prepare database relationship diagram.

### Phase 1 — Authentication and users
- User model, bcrypt hashing, JWT/session lifecycle.
- Login/logout/profile/password change.
- Backend RBAC and resource policy tests.
- Protected frontend routes.

### Phase 2 — Core CRM data
- Companies CRUD, search, filters, sorting, pagination.
- Contacts CRUD and company relationship.
- Leads CRUD, stage transitions, assignment and notes.
- Validate authorization for every resource operation.

### Phase 3 — Activity and intent
- Demo jewellery ERP website.
- Explicit visitor/company association.
- Validated activity ingestion and idempotency.
- Backend scoring service and explainable breakdown.
- High-intent notification trigger.

### Phase 4 — Campaigns
- Campaign CRUD and lifecycle.
- Audience criteria and campaign-account membership.
- Campaign performance calculations.
- Clearly labelled simulated activity where used.

### Phase 5 — Tasks, notifications, analytics
- Task management and overdue behavior.
- Persistent notifications and authenticated Socket.IO.
- MongoDB aggregation-based analytics.
- Scope analytics by role.

### Phase 6 — Hardening and delivery
- Complete unit/integration/API/security tests.
- Postman collection and API docs.
- Error states, loading states, accessibility, responsive behavior.
- CI checks, deployment, backups and restore plan.
- README, `.env.example`, screenshots, presentation and demo video.

---

## 21. Definition of Done

A feature is not complete because its screen looks finished.

A feature is complete only when:
- Its acceptance criteria are met.
- Backend validation exists.
- Authentication and authorization are enforced.
- Data relationships and indexes are appropriate.
- Business rules live in services, not only in the UI.
- Loading, empty, success, and error states are handled.
- Unit/integration/API tests cover important behavior.
- No secrets or sensitive data are exposed.
- API documentation/Postman examples are updated.
- The feature works with realistic database records.
- Logs and error responses are safe.
- The Task Audit Report records files changed, tests run, manual checks, risks, and remaining work.

### Release gate

Before calling a release ready, verify:
- All source-required modules are implemented or explicitly documented as incomplete.
- Every role has been tested against allowed and forbidden actions.
- Dashboard metrics are database-backed.
- Intent score is backend-calculated, capped at 100, explainable, and idempotent.
- Notifications are persisted and delivered only to the correct user.
- Demo tracking does not claim anonymous company identification.
- `.env.example` contains placeholders only.
- Git repository contains no credentials.
- Deployment and database backup/restore have been checked.
- README and API documentation match the actual implementation.

---

## 22. Important engineering rules for AI coding agents

When using Google Antigravity or another coding agent:

1. Read `AGENTS.md`, `SKILL.md`, `requirement.md`, `context.md`, and this architecture document before making structural changes.
2. Treat the original project documentation as the functional source of truth.
3. Do not silently change MERN, JavaScript, required roles, modules, or source-defined scoring weights.
4. Classify new work as source requirement, approved decision, recommendation, optional later, or open decision.
5. Do not invent missing business rules. Ask for approval when an open decision affects schema, authorization, scoring, campaign membership, or data lifecycle.
6. Implement one bounded feature at a time.
7. Inspect existing code before editing; preserve working conventions.
8. Do not create duplicate models, duplicate API clients, or parallel design systems.
9. Add tests with business logic and security-sensitive changes.
10. Run the relevant tests/build and report exact results. Never claim tests passed if they were not run.
11. Do not mark a feature complete based only on generated code or a successful build.
12. After every coding task, produce the required Task Audit Report: prompt coverage, traceability, files changed, architecture impact, data/security impact, tests, manual verification, risks, and remaining work.
13. Prefer simple, explicit, documented solutions over unnecessary enterprise infrastructure.
14. Never expose secrets, use real customer data in demo fixtures, or bypass backend authorization.

---

## 23. Final architecture position

**Recommended target:** a secure, feature-oriented MERN modular monolith with a React client, Express REST API, MongoDB/Mongoose persistence, backend-owned business services, JWT-based authentication, role and resource authorization, Socket.IO notifications, and database-backed analytics.

This gives MarketPulse a clean foundation that can be tested, explained in interviews, deployed as a practical student project, and upgraded incrementally. It avoids premature microservices while preserving clear module boundaries and explicit extension points.

The architecture is a blueprint, not proof that the application has already been implemented or security-audited. Verify each control in code and tests before describing it as complete.
