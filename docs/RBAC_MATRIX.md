# MarketPulse — Role-Based Access Control Matrix (`docs/RBAC_MATRIX.md`)

**Enforcement principle:** Backend middleware and service-level resource policies are the sole security boundary. Frontend route guards and hidden buttons are UX conveniences only. Unspecified permissions are **denied by default**.

---

## 1. Roles (`[SOURCE-CORE]`)

| Role | Identifier | Primary Scope |
|---|---|---|
| **Admin** | `Admin` | Application-wide administration, users/roles, all CRM & marketing records, global analytics |
| **Sales Manager** | `Sales Manager` | Team sales operations, companies, contacts, all leads, rep assignment, sales tasks & analytics |
| **Sales Representative** | `Sales Representative` | Assigned companies, contacts on assigned companies, assigned leads, notes, follow-up tasks, personal analytics |
| **Marketing Manager** | `Marketing Manager` | Campaigns, target audience selection, company/contact discovery for targeting, campaign analytics |

---

## 2. Resource × Action Permission Matrix

Legend:
- **All** — Allowed on all non-archived (and archived where applicable) records.
- **Scoped** — Allowed only on records owned by or assigned to the authenticated user (see Section 3).
- **Self** — Allowed only on the authenticated user's own account.
- **No** — Denied with `403 FORBIDDEN`.

| Resource & Action | Admin | Sales Manager | Sales Representative | Marketing Manager |
|---|:---:|:---:|:---:|:---:|
| **Auth & Profile** | | | | |
| Register (`POST /api/auth/register`) | Public (creates `Sales Representative` only) | Public | Public | Public |
| Login / Logout / Current session | Self | Self | Self | Self |
| View & update own profile / change password | Self | Self | Self | Self |
| **Users (`/api/users`)** | | | | |
| List all users | All | Sales Reps list (for assignment) | Sales Reps basic list (read-only) / Self | No |
| Create user with any role | All | No | No | No |
| Update user details / role / active status | All | No | No | No |
| Delete / deactivate user | All (cannot delete self) | No | No | No |
| **Companies (`/api/companies`)** | | | | |
| List & view company details + score breakdown | All | All | Scoped (assigned companies or companies with assigned leads) | All (read-only for audience targeting) |
| Create company | All | All | No | No |
| Update company details | All | All | No | No |
| Assign company owner (`assignedTo`) | All | All | No | No |
| Archive / delete company | All | All | No | No |
| **Contacts (`/api/contacts`)** | | | | |
| List & view contacts | All | All | Scoped (contacts of accessible companies) | All (read-only for campaign reach) |
| Create / update contact | All | All | Scoped (on assigned companies) | No |
| Delete contact | All | All | No | No |
| **Leads (`/api/leads`)** | | | | |
| List & view leads | All | All | Scoped (`assignedTo === user.id`) | All (read-only campaign conversion visibility) |
| Create lead | All | All | Scoped (for assigned companies, auto-assigned to self) | No |
| Assign / reassign lead (`assignedTo`) | All | All | No | No |
| Update lead status, notes, follow-up, value | All | All | Scoped (`assignedTo === user.id`) | No |
| Delete lead | All | All | No | No |
| **Activities (`/api/activities`)** | | | | |
| Public demo tracker ingestion (`POST /api/activities`) | Public (validated demo key + rate-limited) | Public | Public | Public |
| View company activity timeline | All | All | Scoped (accessible companies) | All |
| Trigger intent recalculation | All | All | No | No |
| **Campaigns (`/api/campaigns`)** | | | | |
| List & view campaign details + analytics | All | All (read-only) | No | All |
| Create / update / status change campaign | All | No | No | All |
| Manage `CampaignAccounts` target membership | All | No | No | All |
| Archive / delete campaign | All | No | No | All |
| **Tasks (`/api/tasks`)** | | | | |
| List & view tasks | All | All | Scoped (`assignedTo === user.id` or `createdBy === user.id`) | Scoped (`assignedTo === user.id` or `createdBy === user.id`) |
| Create task | All (assign anyone) | All (assign self or Sales Reps) | Self (assign to self on accessible records) | Self (assign to self) |
| Update task / mark complete | All | All | Scoped (`assignedTo === user.id` or `createdBy === user.id`) | Scoped (`assignedTo === user.id` or `createdBy === user.id`) |
| Delete task | All | All | Scoped (`createdBy === user.id`) | Scoped (`createdBy === user.id`) |
| **Notifications (`/api/notifications`)** | | | | |
| List & mark read / mark all read | Self (`recipientId === user.id`) | Self | Self | Self |
| Socket.IO real-time room `user:<id>` | Self only | Self only | Self only | Self only |
| **Analytics (`/api/analytics/dashboard`)** | | | | |
| View dashboard KPIs & charts | Global scope | Global / Sales scope | Scoped to assigned companies & leads | Marketing & target account scope |

---

## 3. Record-Level Scope Rules

1. **Sales Representative Isolation:**
   - A Sales Representative can view a Company if `company.assignedTo == user._id` OR if at least one Lead exists with `lead.companyId == company._id && lead.assignedTo == user._id`.
   - Direct requests by ID (`GET /api/companies/:id`, `GET /api/leads/:id`, `PUT /api/leads/:id`, `PATCH /api/tasks/:id`) verify record ownership/assignment on the server and return `403 FORBIDDEN` when outside scope.
2. **Privilege Escalation Prevention:**
   - `POST /api/auth/register` ignores any `role` field in the request body and always assigns `'Sales Representative'`.
   - Profile update (`PUT /api/auth/profile`) allowlists only `name`, `phone`, `department`, `jobTitle`—never `role`, `status`, or `passwordHash`.
   - Inactive accounts (`status === 'Inactive'`) are rejected during login and inside JWT authentication middleware (`401` / `403`).
3. **Notification & Socket Isolation:**
   - Notification queries always include `{ recipientId: req.user._id }`.
   - Socket.IO handshake verifies the JWT and joins solely `user:${user._id.toString()}`; client-supplied room join events are ignored.
