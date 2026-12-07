# MarketPulse

**AI-Powered B2B Sales & Marketing Intelligence Platform**

MarketPulse is an educational full-stack B2B sales and marketing intelligence platform inspired by the core concepts of Account-Based Marketing (ABM) and Go-to-Market (GTM) platforms such as Demandbase.

It helps a fictional jewellery ERP business organize target companies, manage contacts and sales leads, record website engagement, calculate buying-intent scores, manage marketing campaigns, and monitor sales activity through analytics.

> **Project scope:** MarketPulse is an educational implementation of selected ABM and GTM concepts. It is not a clone of Demandbase and does not provide commercial-grade anonymous visitor identification, IP-based company enrichment, or production advertising integrations.

---

## Table of contents

- [Project overview](#project-overview)
- [Business problem](#business-problem)
- [Core objectives](#core-objectives)
- [Features and modules](#features-and-modules)
- [User roles](#user-roles)
- [Technology stack](#technology-stack)
- [System architecture](#system-architecture)
- [Repository structure](#repository-structure)
- [Data model](#data-model)
- [Buying-intent scoring](#buying-intent-scoring)
- [Getting started](#getting-started)
- [Environment variables](#environment-variables)
- [Running the application](#running-the-application)
- [API overview](#api-overview)
- [Security](#security)
- [Testing](#testing)
- [Development roadmap](#development-roadmap)
- [Documentation](#documentation)
- [Contributing](#contributing)
- [Project status](#project-status)
- [License](#license)

---

## Project overview

In traditional B2B sales, teams may contact many potential customers without knowing which companies are actively interested in their products. This can lead to inefficient outreach, poorly targeted campaigns, and missed opportunities.

MarketPulse brings relevant account, contact, lead, and engagement information into one workspace. The platform is designed around a fictional company that sells ERP software to jewellery manufacturers, wholesalers, and retailers.

The system is intended to help sales and marketing teams:

- Maintain a centralized database of target companies.
- Manage company contacts and sales opportunities.
- Record engagement on a demonstration business website.
- Calculate and explain company buying-intent scores.
- Identify and prioritize high-intent accounts.
- Build campaigns around defined target audiences.
- Track tasks, follow-ups, and notifications.
- Review business performance through database-backed analytics.

## Business problem

The demonstration business wants to sell jewellery ERP software but faces common B2B challenges:

1. Potential customer information is scattered.
2. The team cannot easily understand which companies are showing interest.
3. Sales representatives need a way to prioritize opportunities.
4. Marketing managers need to identify relevant target accounts.
5. Managers need visibility into lead progress and campaign performance.

MarketPulse addresses these needs through account management, engagement tracking, intent scoring, campaign targeting, and analytics.

## Core objectives

- Build a centralized company and account management system.
- Implement authentication and role-based authorization.
- Manage contacts, leads, assignments, and follow-ups.
- Record website visitor activity from a demonstration website.
- Implement a backend-owned buying-intent scoring engine.
- Manage marketing campaigns and target companies.
- Provide analytics based on persisted application data.
- Implement task management and persistent, real-time notifications.
- Deliver a responsive and maintainable web application.
- Keep the architecture extensible for future AI-powered capabilities.

---

## Features and modules

The application is organized into the following functional modules.

### 1. Authentication and user management

- User registration and login.
- Logout and profile management.
- Password change.
- Password hashing with bcrypt.
- JWT-based authentication.
- Protected frontend routes and backend APIs.
- Role-based authorization enforced by the backend.

### 2. Company and account management

- Create, view, update, and delete or archive company records.
- Search, filter, sort, and paginate company lists.
- View company details and activity timelines.
- Display intent score and intent classification.

Company information includes:

- Company name and website.
- Industry and location.
- Employee count and estimated annual revenue.
- Company size: Small, Medium, or Large.
- Account status: Prospect, Customer, or Inactive.
- Calculated buying-intent score.
- Creation timestamp.

### 3. Contact and lead management

- Associate multiple contacts with a company.
- Store contact name, email, phone, and designation.
- Create and manage sales leads.
- Associate leads with companies and optional contacts.
- Assign leads to sales representatives.
- Update lead stages, add notes, and schedule follow-ups.
- Track converted and lost opportunities.

Lead stages:

`New → Contacted → Qualified → Proposal → Negotiation → Converted / Lost`

### 4. Website activity tracking

A separate demonstration website represents the fictional jewellery ERP business. It includes:

- Home
- Product
- Pricing
- About
- Contact
- Brochure download

The tracking mechanism records relevant interactions and sends events to the MarketPulse backend. Activities can appear in the associated company's activity timeline.

For this educational project, visitor-to-company association may use a simulated company identity or a demonstration form. The project does **not** attempt commercial-grade anonymous visitor identification or IP-based company enrichment.

### 5. Buying-intent scoring engine

The backend calculates a company's buying-intent score from recorded website activities. The score is capped at 100 and classified as Low, Medium, or High intent.

See [Buying-intent scoring](#buying-intent-scoring).

### 6. Marketing campaign management

- Create, edit, and delete or archive campaigns.
- Define target audience criteria.
- Target companies by industry, location, company size, and minimum intent score.
- View companies associated with a campaign.
- Track campaign status and performance.

Campaign statuses:

`Draft`, `Active`, `Completed`

Campaign analytics include targeted companies, targeted contacts, enquiries, converted leads, and conversion rate.

Email delivery and advertising-platform integrations are not required for the educational implementation. Any simulated engagement must be clearly identified as simulated.

### 7. Analytics dashboard

The dashboard is designed to show database-backed metrics, including:

- Total companies.
- Total contacts.
- Total leads.
- High-intent accounts.
- Active campaigns.
- Converted leads.
- Conversion rate.
- Revenue pipeline.

Required visualizations include:

- Leads by status.
- Companies by industry.
- Monthly lead generation.
- Campaign performance.
- High-intent companies.
- Sales representative performance.

Analytics access must follow the authenticated user's permissions.

### 8. Task management and notifications

- Create and assign follow-up tasks.
- Associate tasks with companies or leads.
- Set due dates and update task status.
- View pending and overdue tasks.
- Persist notification history in MongoDB.
- Deliver real-time notifications through Socket.IO.

Required notification events:

- A high-intent company is identified.
- A new lead is assigned.
- A follow-up task is approaching its due date.
- A lead changes status.
- A campaign reaches its target.

---

## User roles

MarketPulse supports four application roles.

| Role | Main responsibilities |
|---|---|
| **Admin** | Manage users and roles, view application records, access application-wide analytics, and manage system settings. |
| **Sales Manager** | View company accounts, manage sales representatives, assign companies and leads, monitor conversion, and view sales analytics. |
| **Sales Representative** | View assigned companies, review activities, manage assigned leads, update lead status, add notes, and create follow-up tasks. |
| **Marketing Manager** | Create campaigns, define target audiences, select target companies, monitor campaign performance, and view marketing analytics. |

The backend is the source of truth for permissions. Hiding a button or page in the frontend is not a substitute for API authorization.

---

## Technology stack

The project documentation specifies the MERN stack.

| Layer | Technology |
|---|---|
| Frontend | React.js, JavaScript, HTML5, CSS3 |
| UI styling | Tailwind CSS or Bootstrap |
| Client routing | React Router |
| API communication | Axios or Fetch API |
| Charts | Recharts or Chart.js |
| Backend | Node.js, Express.js |
| API style | REST |
| Authentication | JWT |
| Password hashing | bcrypt |
| Database | MongoDB |
| ODM | Mongoose |
| Real-time notifications | Socket.IO |
| File uploads | Multer, where applicable |
| API testing | Postman |
| Version control | Git and GitHub |

Additional libraries may be introduced when needed, while keeping the primary application architecture MERN.

---

## System architecture

MarketPulse is designed as a **modular monolith** for the initial implementation.

This keeps deployment and development manageable while giving each business capability a clear boundary. It avoids the operational overhead of starting with microservices and leaves room for future separation if real scaling requirements justify it.

```mermaid
flowchart TB
    USER[Sales and Marketing Users]
    DEMO[Jewellery ERP Demo Website]
    CLIENT[React Frontend]
    TRACK[Website Tracking Client]
    API[Express REST API]
    AUTH[Authentication and Authorization]
    MODULES[Feature Modules and Services]
    DB[(MongoDB)]
    SOCKET[Socket.IO]

    USER --> CLIENT
    DEMO --> TRACK
    CLIENT -->|HTTPS| API
    TRACK -->|Activity events| API
    CLIENT <-->|Authenticated realtime events| SOCKET
    API --> AUTH
    AUTH --> MODULES
    MODULES <--> DB
    MODULES --> SOCKET
```

### Architectural principles

- Keep business logic in backend services, not route handlers or React components.
- Separate routes, controllers, services, validation, and persistence concerns.
- Enforce authentication and authorization on the backend.
- Validate all incoming API data.
- Use database indexes and pagination for frequently queried data.
- Keep activity processing idempotent to prevent duplicate scoring.
- Persist notifications before sending real-time events.
- Add caching, queues, or separate services only when justified by measured needs.
- Document breaking API and database changes.

For the detailed architecture, see [`architecture.md`](docs/architecture.md) if the document is stored at that path.

---

## Repository structure

The following is the recommended repository organization. Adjust it to match the actual checked-in implementation.

```text
marketpulse/
├── client/                     # React application
│   ├── public/
│   └── src/
│       ├── app/                 # Router, providers, layouts
│       ├── assets/
│       ├── components/          # Shared and reusable UI
│       ├── features/            # Feature-oriented frontend modules
│       ├── hooks/
│       ├── lib/
│       ├── services/            # API clients
│       ├── styles/
│       └── utils/
│
├── server/                     # Express application
│   ├── src/
│   │   ├── config/
│   │   ├── database/
│   │   ├── middleware/
│   │   ├── modules/             # Backend feature modules
│   │   ├── integrations/
│   │   ├── jobs/
│   │   ├── events/
│   │   ├── sockets/
│   │   ├── shared/
│   │   ├── app.js
│   │   └── server.js
│   └── tests/
│
├── demo-website/               # Fictional jewellery ERP website
├── docs/                       # Architecture, API, database, ADRs
├── postman/                    # Postman collection and environments
├── scripts/
├── .gitignore
├── README.md
└── package.json
```

A backend feature module may follow this structure:

```text
companies/
├── company.routes.js
├── company.controller.js
├── company.service.js
├── company.repository.js
├── company.model.js
├── company.validation.js
└── company.test.js
```

---

## Data model

The project documentation specifies these MongoDB collections:

| Collection | Responsibility |
|---|---|
| `Users` | Application users and roles |
| `Companies` | Target business accounts |
| `Contacts` | People associated with companies |
| `Leads` | Potential sales opportunities |
| `Activities` | Website activity records |
| `Campaigns` | Marketing campaigns |
| `CampaignAccounts` | Companies associated with campaigns |
| `Tasks` | Follow-up tasks |
| `Notifications` | User notifications |

Database implementation should use Mongoose schemas, appropriate references, validation, timestamps, indexes, and consistent relationships. Avoid unnecessary duplication.

---

## Buying-intent scoring

The initial scoring weights are defined by the project specification.

| Website activity | Score |
|---|---:|
| Homepage visit | +5 |
| Product page visit | +10 |
| Pricing page visit | +20 |
| Brochure download | +15 |
| Contact form submission | +30 |
| Repeated website visit | +10 |

### Intent classification

| Score range | Classification |
|---:|---|
| 0–39 | Low Intent |
| 40–69 | Medium Intent |
| 70–100 | High Intent |

**Rules:**

- Intent scoring is calculated by the backend.
- The final score is normalized to a maximum of 100.
- The score should update when eligible activities are recorded.
- Company details should show an explainable score breakdown.
- Duplicate event processing must not inflate the score.

The exact repeated-visit time window and bonus frequency policy should be explicitly decided and documented before implementation; they are not defined by the initial scoring table.

---

## Getting started

### Prerequisites

Install the following before running the project:

- Node.js (use a currently supported LTS release).
- npm (or the package manager used by the repository).
- MongoDB local installation or a MongoDB Atlas database.
- Git.
- Postman (recommended for API testing).

Check your local versions:

```bash
node --version
npm --version
git --version
```

### 1. Clone the repository

```bash
git clone <YOUR_GITHUB_REPOSITORY_URL>
cd marketpulse
```

Replace the placeholder with the actual repository URL.

### 2. Install dependencies

If the repository uses separate package files:

```bash
cd server
npm install

cd ../client
npm install
```

If the demo website has its own `package.json`, install its dependencies separately:

```bash
cd ../demo-website
npm install
```

If the repository is configured with npm workspaces or another monorepo tool, follow the root `package.json` scripts instead.

### 3. Configure environment variables

Create local environment files from the example files, if provided:

```bash
# From the project root, adapt paths to the actual repository
cp server/.env.example server/.env
cp client/.env.example client/.env
```

On Windows PowerShell:

```powershell
Copy-Item server/.env.example server/.env
Copy-Item client/.env.example client/.env
```

Fill in the values locally. Never commit real secrets or `.env` files.

### 4. Start MongoDB

Start your local MongoDB service or configure a MongoDB Atlas connection string in the backend environment.

### 5. Start the backend and frontend

Use the scripts defined in each package's `package.json`. A common development setup is:

```bash
# Terminal 1
cd server
npm run dev
```

```bash
# Terminal 2
cd client
npm run dev
```

Start the demo website in a third terminal if it is maintained as a separate application:

```bash
cd demo-website
npm run dev
```

> **Important:** These are conventional commands, not a claim about the scripts currently configured in your repository. Check each `package.json` and use its actual script names. The project README should be updated if the implementation uses different commands or ports.

---

## Environment variables

The exact variable names depend on the implementation. The following table describes the typical configuration required.

### Backend — `server/.env`

```dotenv
NODE_ENV=development
PORT=5000

MONGODB_URI=mongodb://127.0.0.1:27017/marketpulse

CLIENT_ORIGIN=http://localhost:5173

JWT_ACCESS_SECRET=replace_with_a_long_random_secret
JWT_REFRESH_SECRET=replace_with_another_long_random_secret

LOG_LEVEL=debug
```

Add only variables actually used by the backend. If the chosen JWT/session implementation does not use refresh tokens or cookie secrets, do not add unused variables.

### Frontend — `client/.env`

For a Vite-based React application, a public API base URL may look like:

```dotenv
VITE_API_BASE_URL=http://localhost:5000/api/v1
```

For a different React build tool, use that tool's required public environment-variable naming convention.

**Never place database credentials, JWT secrets, private API keys, or other server secrets in frontend environment variables.** Frontend-exposed variables are visible to users.

---

## Running the application

The application consists of up to three separately runnable parts:

| Application | Responsibility |
|---|---|
| React client | Internal MarketPulse dashboard and workflows |
| Express server | REST APIs, business logic, authentication, database access, Socket.IO |
| Demo website | Fictional jewellery ERP marketing website and activity tracking |

The frontend communicates with the backend through REST APIs. The demo website sends approved activity events to the backend. Authenticated dashboard users receive real-time notifications through Socket.IO.

Use the actual local URLs and ports configured in the repository. Do not assume the example ports above are final.

---

## API overview

The backend exposes RESTful APIs. The following routes are the initial project API reference; the implemented API may add resource details, assignment, status, archive, and reporting endpoints.

| Method | Endpoint | Purpose |
|---|---|---|
| `POST` | `/api/auth/register` | Register a user |
| `POST` | `/api/auth/login` | Authenticate a user |
| `GET` | `/api/users` | Retrieve users |
| `GET` | `/api/companies` | Retrieve companies |
| `POST` | `/api/companies` | Create a company |
| `GET` | `/api/companies/:id` | Retrieve company details |
| `PUT` | `/api/companies/:id` | Update a company |
| `DELETE` | `/api/companies/:id` | Delete a company |
| `GET` | `/api/contacts` | Retrieve contacts |
| `POST` | `/api/contacts` | Create a contact |
| `GET` | `/api/leads` | Retrieve leads |
| `POST` | `/api/leads` | Create a lead |
| `PUT` | `/api/leads/:id` | Update a lead |
| `GET` | `/api/activities` | Retrieve activities |
| `POST` | `/api/activities` | Record an activity |
| `GET` | `/api/campaigns` | Retrieve campaigns |
| `POST` | `/api/campaigns` | Create a campaign |
| `GET` | `/api/tasks` | Retrieve tasks |
| `POST` | `/api/tasks` | Create a task |
| `GET` | `/api/notifications` | Retrieve notifications |
| `GET` | `/api/analytics/dashboard` | Retrieve dashboard analytics |

If the implementation uses a versioned API prefix such as `/api/v1`, document the final paths in the API documentation and Postman collection.

---

## Security

Security controls must be implemented and verified in the backend, not merely described in documentation.

The project security baseline includes:

- Password hashing with bcrypt; never store plaintext passwords.
- JWT-based authentication.
- Protected frontend routes and backend APIs.
- Role-based authorization for all protected operations.
- Resource-level checks so users cannot access records outside their permitted scope.
- Server-side validation for request bodies, query parameters, and route parameters.
- Safe handling of MongoDB queries; never pass untrusted client objects directly into database filters.
- Rate limiting for authentication and other sensitive endpoints.
- CORS restricted to trusted frontend origins.
- Secure handling of cookies and tokens according to the selected authentication design.
- Environment variables for secrets; `.env` files must not be committed.
- No password hashes, tokens, or secrets in API responses or logs.
- File type and size validation if uploads are implemented.
- Authenticated, user-specific Socket.IO connections and notification rooms.
- Tests for unauthorized access and role/resource boundaries.

Use fictional data in demos and screenshots. Do not represent simulated activity as verified real-world company identification.

---

## Testing

Backend APIs should be tested with Postman. Automated tests should be added for important business rules and access-control boundaries.

The project test plan should cover:

- Registration with valid and invalid information.
- Login with correct and incorrect credentials.
- Unauthorized API access.
- Role-based permissions.
- Company creation, modification, deletion, search, filtering, sorting, and pagination.
- Contact and lead management.
- Activity recording.
- Intent score calculation and duplicate-event protection.
- Campaign creation and audience filtering.
- Database-backed dashboard analytics.
- Task creation, status updates, and completion.
- Notification generation and recipient authorization.
- Frontend handling of API errors and loading states.

Before describing the project as production-ready, verify the implemented security controls, tests, deployment configuration, and backup/restore process.

---

## Development roadmap

The project documentation defines the following development milestones:

| Milestone | Focus |
|---|---|
| 1 | Requirement analysis, UI planning, wireframes, database design, ER diagram |
| 2 | React frontend foundation, navigation, dashboard, company pages, reusable components |
| 3 | Express backend, MongoDB connection, Mongoose schemas, REST APIs, CRUD |
| 4 | Authentication, JWT, password hashing, protected routes, role-based access |
| 5 | Contacts, leads, activity tracking, intent scoring, campaigns |
| 6 | Analytics, tasks, notifications, Socket.IO |
| 7 | Testing, bug fixing, GitHub repository, deployment, final demonstration |

Recommended implementation order is to complete the foundations and core CRM workflows before adding optional AI capabilities.

---

## Documentation

Keep the project documentation synchronized with the implementation.

| Document | Purpose |
|---|---|
| `requirement.md` | Functional requirements and scope |
| `AGENTS.md` | Engineering rules and coding-agent instructions |
| `SKILL.md` | UI/UX skills and design workflow |
| `context.md` | Product and project context |
| `design.md` | Visual design system and UI/UX guidance |
| `architecture.md` | System architecture and engineering blueprint |
| `AUDIT_REPORT.md` | Requirements and documentation audit |
| `docs/api/` | API contracts and examples |
| `docs/database/` | Schemas, relationships, and database diagrams |
| `docs/decisions/` | Architecture Decision Records (ADRs) |
| `postman/` | Postman collection and test environments |

If these files are stored in a different directory, update the paths in this table to match the repository.

---

## Contributing

Contributions should preserve the project's architecture and functional requirements.

1. Read the project requirements and architecture documentation before making structural changes.
2. Keep features organized by module.
3. Keep business logic out of route handlers and UI components.
4. Validate all untrusted input on the server.
5. Enforce role and resource permissions in backend operations.
6. Add or update tests when business logic or access control changes.
7. Update API and database documentation when contracts or schemas change.
8. Do not commit `.env` files, credentials, private keys, or real customer data.
9. Run relevant tests and builds before submitting changes.
10. Document architectural decisions that affect the stack, data model, security, or module boundaries.

---

## Project status

This README describes the intended product scope and engineering baseline. It does not certify that every module has already been implemented.

Update this section as development progresses. Mark a feature complete only after its frontend, backend, database behavior, authorization, and relevant tests have been verified.

Suggested status labels:

- `Planned` — not started.
- `In Progress` — implementation underway.
- `Implemented` — feature code exists.
- `Verified` — acceptance criteria and relevant tests have passed.

---

## License

No license has been specified yet. Add a `LICENSE` file and replace this section once the project owner selects a license. Until then, do not assume that the repository grants permission for reuse or redistribution.
# MarketPulse-AI-Powered-B2B-Sales-Marketing-Intelligence-Platform
