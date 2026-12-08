# MarketPulse

**AI-Powered B2B Sales & Marketing Intelligence Platform (MERN)**

MarketPulse is an educational full-stack B2B Account-Based Marketing (ABM) and Go-to-Market (GTM) intelligence platform inspired by core concepts from Demandbase.

Built around a fictional B2B software vendor (**AurumERP** — Cloud ERP for Jewellery Manufacturers, Wholesalers, and Retailers), MarketPulse connects target account management, stakeholder contacts, sales pipeline tracking, public demo website engagement tracking, a deterministic backend buying-intent scoring engine, marketing campaign audience targeting, follow-up tasks, real-time Socket.IO notifications, and MongoDB aggregation analytics.

> **Educational Scope Notice:** MarketPulse demonstrates ABM and sales-intelligence engineering patterns. Visitor-to-company tracking on the demonstration ERP website uses an explicit, user-selectable `demoVisitorKey` banner rather than covert IP enrichment or commercial anonymous identity resolution. Campaign email/ad delivery is not performed; any simulated campaign touch is explicitly labeled `Demo / Simulated`.

---

## Architecture & Applications

The repository runs as a **MERN modular monolith** comprising three coordinated applications:

| Application | Directory | Default Local URL | Responsibility |
|---|---|---|---|
| **Backend REST & Realtime API** | `server/` | `http://localhost:5000/api` (and `/api/v1`) | Express 5 REST API, Mongoose models, JWT + `HttpOnly` cookie auth, RBAC, Intent Engine, Socket.IO, MongoDB aggregations |
| **MarketPulse SaaS Workspace** | `client/` | `http://localhost:5173` | Internal role-aware React (Vite + Tailwind CSS + Recharts) workspace for Admin, Sales Manager, Sales Rep, and Marketing Manager |
| **AurumERP Demo Website** | `demo-website/` | `http://localhost:5174` | Separate public-facing Jewellery ERP product website (`Home`, `Product`, `Pricing`, `About`, `Contact`, `Brochure Download`) sending tracked events to MarketPulse |

```mermaid
flowchart TB
    USER[Admin / Sales / Marketing Users]
    DEMO[AurumERP Demo Jewellery Website :5174]
    CLIENT[MarketPulse React Client :5173]
    API[Express REST API :5000/api]
    SOCKET[Authenticated Socket.IO Gateway]
    DB[(MongoDB / Atlas)]

    USER --> CLIENT
    CLIENT -->|HTTPS + HttpOnly JWT Cookie| API
    DEMO -->|Validated Demo Tracking Events| API
    CLIENT <-->|Per-user room user:id| SOCKET
    API <--> DB
    API --> SOCKET
```

---

## Core Modules Implemented (`[SOURCE-CORE]`)

1. **Authentication & User Management:** Registration, login, logout, `bcryptjs` password hashing, `HttpOnly` JWT cookies (plus `Bearer` header support for Postman), `tokenVersion` session revocation on password change/deactivation, profile editing, and Admin user/role management.
2. **Company & Account Management:** Full CRUD + soft-archiving, debounced search, industry/location/size/status/intent filters, sorting by intent score & annual revenue, server-side pagination, and a tabbed Company Account Workspace.
3. **Contact & Lead Management:** Multiple stakeholder contacts per company; 7-stage sales pipeline (`New → Contacted → Qualified → Proposal → Negotiation → Converted / Lost`), Sales Rep assignment, interaction notes log, and follow-up dates.
4. **Demo Website Activity Tracking:** Separate AurumERP website tracking `Homepage Visit` (+5), `Product Page Visit` (+10), `Pricing Page Visit` (+20), `Brochure Download` (+15), `Contact Form Submission` (+30 + optional Lead creation), and `Repeated Website Visit` (+10) with `idempotencyKey` replay protection.
5. **Buying-Intent Scoring Engine:** Deterministic backend scoring clamped to `0–100`, classified into `Low (0–39)`, `Medium (40–69)`, and `High (70–100)`, with an event-by-event scoring breakdown ledger and automatic High-Intent crossover alerts.
6. **Marketing Campaign Management:** Audience targeting by industry, location, company size, and minimum intent score; live audience preview; persisted `CampaignAccounts` join collection with unique `{ campaignId, companyId }` index; and 5 campaign performance metrics.
7. **Analytics Dashboard:** 8 database-backed KPIs and 6 Recharts visualizations powered by MongoDB aggregation pipelines and scoped to the signed-in user's role.
8. **Tasks & Real-Time Notifications:** Follow-up tasks with derived `Overdue` detection, 24-hour due-soon alerts, persistent `Notifications` history in MongoDB, and authenticated per-user Socket.IO delivery.

---

## Four User Roles

| Role | Access Summary |
|---|---|
| **Admin** | Manage users & roles, full CRUD across all modules, global analytics |
| **Sales Manager** | Manage companies, contacts, team leads, rep assignments, sales tasks & analytics |
| **Sales Representative** | Scoped strictly to assigned companies, contacts, leads, notes, tasks & personal analytics |
| **Marketing Manager** | Create & manage ABM campaigns, `CampaignAccounts` audience selection, campaign analytics |

See [`docs/RBAC_MATRIX.md`](docs/RBAC_MATRIX.md) for the complete endpoint-by-role permission table.

---

## Buying-Intent Scoring Rules

| Website Activity | Points |
|---|---:|
| Homepage visit (`/`) | `+5` |
| Product page visit (`/product`) | `+10` |
| Pricing page visit (`/pricing`) | `+20` |
| Brochure download (`/brochure`) | `+15` |
| Contact form submission (`/contact`) | `+30` |
| Repeated website visit (new session ≥ 30m after prior activity, max once per 24h) | `+10` |

- **Low Intent:** `0–39` · **Medium Intent:** `40–69` · **High Intent:** `70–100` (capped at `100`).

---

## Repository Structure

```text
marketpulse/
├── client/                     # MarketPulse React + Vite + Tailwind SaaS frontend (:5173)
│   ├── src/
│   │   ├── app/                # Router, ProtectedRoute, Auth/Socket/Toast providers
│   │   ├── components/         # Reusable UI primitives, skeletons, ErrorBoundary, DataTableControls, AppLayout
│   │   ├── features/           # Auth, Dashboard, Companies, Contacts, Leads, Campaigns, Tasks, Notifications, Users
│   │   ├── hooks/
│   │   ├── lib/                # Axios client, constants, currency/date formatters
│   │   ├── services/           # Typed REST service wrappers
│   │   └── test/               # Vitest + React Testing Library tests
│   └── .env.example
├── server/                     # Express 5 + Mongoose + Socket.IO backend (:5000)
│   ├── src/
│   │   ├── config/             # Zod env validation, CORS, cookies, Multer upload
│   │   ├── database/           # MongoDB connection, ping check & deterministic demo seed
│   │   ├── middleware/         # Auth, RBAC, CSRF, NoSQL sanitizer, rate limiters, Zod validator, error handler
│   │   ├── modules/            # auth, users, companies, contacts, leads, activities, intent, campaigns, tasks, notifications, analytics
│   │   ├── routes/             # Central API router mounted on /api and /api/v1
│   │   ├── shared/             # AppError, pagination helpers, redacted JSON logger, shared Zod schemas
│   │   └── sockets/            # Authenticated Socket.IO per-user room gateway
│   ├── tests/                  # Unit, security & full-stack HTTP + Socket.IO + MongoDB integration tests
│   └── .env.example
├── demo-website/               # AurumERP public Jewellery ERP demo site (:5174)
├── docs/                       # Architecture, Database, ER Diagram, API, RBAC, Security, Runbooks, Decisions, Test Plan
├── postman/                    # Postman v2.1 API collection & local environment
├── .env.example
├── .gitignore
└── package.json
```

---

## Getting Started

### 1. Prerequisites
- **Node.js** `v20+` (verified on `v24.17.0` LTS) & **npm**
- **MongoDB Atlas** URI or local MongoDB instance

### 2. Install All Dependencies
```powershell
npm run install:all
```

### 3. Configure Environment Variables
Copy `.env.example` to `.env` in the repository root (or `server/.env`) and fill in `MONGODB_URI` and `JWT_SECRET`:
```powershell
Copy-Item .env.example .env
```
*(Optional frontend overrides can be placed in `client/.env` and `demo-website/.env` from their `.env.example` files.)*

### 4. Seed Demo Accounts & Sample Jewellery Records
```powershell
npm run seed
```

### 5. Run All Three Servers Concurrently
```powershell
npm run dev
```
- **MarketPulse SaaS App:** `http://localhost:5173`
- **AurumERP Demo Website:** `http://localhost:5174`
- **Backend Health & Readiness:** `http://localhost:5000/api/health` (`/ready`, `/live`)

---

## Demo Role Credentials (Development Seed)

Password for all seeded demo accounts: **`Demo@12345`** *(Login screen also includes 1-click Quick Fill buttons)*

| Role | Email |
|---|---|
| **Admin** | `admin@marketpulse.example.com` |
| **Sales Manager** | `sales.manager@marketpulse.example.com` |
| **Sales Representative** | `sales.rep@marketpulse.example.com` *(also `meera.rep@marketpulse.example.com`)* |
| **Marketing Manager** | `marketing@marketpulse.example.com` |

See [`docs/DEMO_ACCOUNTS.md`](docs/DEMO_ACCOUNTS.md) for the complete 5-minute end-to-end demonstration walkthrough.

---

## Scripts & Verification Commands

| Command | Action |
|---|---|
| `npm run dev` | Starts `server` (`:5000`), `client` (`:5173`), and `demo-website` (`:5174`) concurrently |
| `npm run dev:server` | Starts Express backend with Nodemon |
| `npm run dev:client` | Starts MarketPulse React client |
| `npm run dev:demo` | Starts AurumERP Demo Website |
| `npm run seed` | Upserts deterministic demo users and jewellery CRM/ABM dataset |
| `npm run lint` | Runs ESLint across `server`, `client`, and `demo-website` |
| `npm test` | Runs backend unit + integration tests (`node:test`) and frontend tests (`vitest`) |
| `npm run build` | Builds production bundles for `client` and `demo-website` |

---

## Technical Documentation Index

- [System Architecture](docs/architecture.md)
- [Database Design (9 Required Collections)](docs/DATABASE_DESIGN.md)
- [Entity-Relationship Diagram](docs/ER_DIAGRAM.md)
- [REST API Documentation](docs/API_DOCUMENTATION.md)
- [RBAC Permission Matrix](docs/RBAC_MATRIX.md)
- [Security Controls](docs/SECURITY.md)
- [Analytics & KPI Definitions](docs/ANALYTICS_DEFINITIONS.md)
- [Approved & Open Decisions](docs/OPEN_DECISIONS.md)
- [Demo Accounts & Walkthrough](docs/DEMO_ACCOUNTS.md)
- [Test Plan & Requirement Traceability](docs/TEST_PLAN.md)
- [Database Backup & Recovery Runbook](docs/runbooks/DATABASE_BACKUP_RECOVERY.md)
- [Audit Report](AUDIT_REPORT.md)
- [Postman Collection](postman/MarketPulse.postman_collection.json)
