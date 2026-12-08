# MarketPulse — REST API Documentation (`docs/API_DOCUMENTATION.md`)

**Base URLs:** Both `http://localhost:5000/api` (`[SOURCE-CORE]`) and `http://localhost:5000/api/v1` (`[RECOMMENDED]` versioned alias) mount the identical router.

---

## 1. Response & Error Envelope

### Success (`200 OK` / `201 Created`)
```json
{
  "success": true,
  "data": { ... },
  "meta": {
    "requestId": "6f7b9a10-...",
    "pagination": {
      "total": 42,
      "page": 1,
      "limit": 10,
      "totalPages": 5,
      "hasNextPage": true,
      "hasPrevPage": false
    }
  }
}
```

### Error (`400`, `401`, `403`, `404`, `409`, `429`, `500`)
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "email: Valid email address is required",
    "details": [{ "field": "email", "message": "Valid email address is required" }]
  },
  "meta": {
    "requestId": "6f7b9a10-..."
  }
}
```

---

## 2. Authentication & CSRF Convention

- **Browser Sessions:** `POST /api/auth/login` sets an `HttpOnly`, `SameSite=Lax` cookie (`mp_access_token`). State-changing browser requests include header `X-Requested-With: MarketPulseClient`.
- **Postman / CLI Clients:** May authenticate either via the automatic cookie jar OR `Authorization: Bearer <accessToken>`.

---

## 3. Complete Endpoint Reference

### 3.1 System & Files
| Method | Endpoint | Auth / Roles | Purpose |
|---|---|---|---|
| `GET` | `/health`, `/api/health` | Public | Server liveness, uptime, memory RSS (`memoryRssMB`), and live MongoDB ping (`pingMs`) |
| `GET` | `/api/health/ready` | Public | Readiness probe verifying active MongoDB `admin().ping()` (`200` when ready, `503` if degraded) |
| `GET` | `/api/health/live` | Public | Lightweight process liveness probe (`{ status: 'alive', uptimeSeconds }`) |
| `GET` | `/api/brochure/download` | Public | Downloads the AurumERP Jewellery Product Brochure |
| `POST` | `/api/files/upload` | `Admin`, `Marketing Manager` (rate-limited) | Multer multipart file upload (`PDF`, `PNG`, `JPEG`, `WEBP`, `CSV` ≤ 5 MB) |

### 3.2 Authentication (`/api/auth`)
| Method | Endpoint | Auth / Roles | Purpose |
|---|---|---|---|
| `POST` | `/api/auth/register` | Public (rate-limited) | Self-register as `Sales Representative` (`name`, `email`, `password`) |
| `POST` | `/api/auth/login` | Public (rate-limited) | Authenticate user, set `HttpOnly` cookie, return `{ user, accessToken }` |
| `POST` | `/api/auth/logout` | Any | Clear `HttpOnly` session cookie |
| `GET` | `/api/auth/me` | Authenticated | Return active authenticated user profile |
| `PUT` | `/api/auth/profile` | Authenticated | Update own `name`, `phone`, `jobTitle`, `department` |
| `POST` | `/api/auth/change-password` | Authenticated | Verify `currentPassword`, hash `newPassword`, increment `tokenVersion` |

### 3.3 Users (`/api/users`)
| Method | Endpoint | Auth / Roles | Purpose |
|---|---|---|---|
| `GET` | `/api/users` | `Admin` (full list), `Sales Manager`/`Sales Rep` (sales team list) | Search/filter/paginate users (`?search=&role=&status=&page=&limit=`) |
| `GET` | `/api/users/:id` | `Admin` | Retrieve user by ID |
| `POST` | `/api/users` | `Admin` | Create user with explicit `role` and `status` |
| `PUT` | `/api/users/:id` | `Admin` | Update user details, role, active status, or reset password |
| `DELETE` | `/api/users/:id` | `Admin` | Delete user account (self-deletion blocked) |

### 3.4 Companies (`/api/companies`)
| Method | Endpoint | Auth / Roles | Purpose |
|---|---|---|---|
| `GET` | `/api/companies` | All roles (Sales Rep scoped to assigned accounts) | Search, filter (`industry`, `location`, `size`, `status`, `intentLevel`), sort (`intentScore`, `annualRevenue`, `createdAt`, `name`), paginate |
| `POST` | `/api/companies` | `Admin`, `Sales Manager` | Create company account and generate `demoVisitorKey` |
| `GET` | `/api/companies/:id` | All roles (scoped) | Full Account Workspace: firmographics, deterministic `intentBreakdown`, contacts, leads, activities, tasks, campaigns |
| `PUT` | `/api/companies/:id` | `Admin`, `Sales Manager` | Update company details and `assignedTo` owner |
| `DELETE` | `/api/companies/:id` | `Admin`, `Sales Manager` | Soft-archive company (`isArchived: true`) preserving activity/lead history |
| `POST` | `/api/companies/bulk-archive` | `Admin`, `Sales Manager` | Bulk soft-archive 1–50 selected companies (`{ ids }`) |
| `POST` | `/api/companies/:id/recalculate-intent` | `Admin`, `Sales Manager` | Deterministically recompute intent score from recorded activities |

### 3.5 Contacts (`/api/contacts`)
| Method | Endpoint | Auth / Roles | Purpose |
|---|---|---|---|
| `GET` | `/api/contacts` | All roles (scoped) | List/search/sort contacts (`?companyId=&search=&sortBy=createdAt|firstName|lastName|email|designation&sortOrder=asc|desc&page=&limit=`) |
| `GET` | `/api/contacts/:id` | All roles (scoped) | Contact details |
| `POST` | `/api/contacts` | `Admin`, `Sales Manager`, `Sales Rep` (assigned companies) | Create stakeholder contact linked to `companyId` |
| `PUT` | `/api/contacts/:id` | `Admin`, `Sales Manager`, `Sales Rep` (assigned companies) | Update contact details |
| `DELETE` | `/api/contacts/:id` | `Admin`, `Sales Manager` | Delete contact and detach `contactId` on linked leads |
| `POST` | `/api/contacts/bulk-delete` | `Admin`, `Sales Manager` | Bulk delete 1–50 selected contacts and detach lead references (`{ ids }`) |

### 3.6 Leads (`/api/leads`)
| Method | Endpoint | Auth / Roles | Purpose |
|---|---|---|---|
| `GET` | `/api/leads` | All roles (`Sales Rep` scoped to `assignedTo`) | List/filter/sort leads (`?status=&assignedTo=&companyId=&search=&sortBy=&sortOrder=&page=&limit=`) |
| `GET` | `/api/leads/:id` | All roles (scoped) | Lead details with interaction notes |
| `POST` | `/api/leads` | `Admin`, `Sales Manager`, `Sales Rep` | Create lead; emits `LEAD_ASSIGNED` notification when assigned |
| `PUT` | `/api/leads/:id` | `Admin`, `Sales Manager`, `Sales Rep` (assigned only) | Update stage (`New` → `Converted`/`Lost`), value, assignee, follow-up, notes; emits `LEAD_STATUS_CHANGED` and checks `CAMPAIGN_TARGET_REACHED` |
| `POST` | `/api/leads/bulk-update` | `Admin`, `Sales Manager` (status/assignee), `Sales Rep` (own assigned status only) | Bulk update 1–50 selected leads (`{ ids, status?, assignedTo? }`) |
| `POST` | `/api/leads/:id/notes` | `Admin`, `Sales Manager`, `Sales Rep` (assigned only) | Append timestamped interaction note |
| `DELETE` | `/api/leads/:id` | `Admin`, `Sales Manager` | Delete lead |

### 3.7 Website Activities & Intent Tracking (`/api/activities`)
| Method | Endpoint | Auth / Roles | Purpose |
|---|---|---|---|
| `GET` | `/api/activities/demo-companies` | Public (rate-limited) | Lists active demo companies & `demoVisitorKey` values for the Demo ERP Website selector |
| `POST` | `/api/activities` | Public (`demoVisitorKey` required) or Authenticated | Records `HOMEPAGE_VISIT` (+5), `PRODUCT_PAGE_VISIT` (+10), `PRICING_PAGE_VISIT` (+20), `BROCHURE_DOWNLOAD` (+15), `CONTACT_FORM_SUBMISSION` (+30 + optional Lead creation), `REPEATED_VISIT` (+10); idempotent via `idempotencyKey`; triggers `HIGH_INTENT_COMPANY` alert at score ≥ 70 |
| `GET` | `/api/activities` | Authenticated (scoped) | Paginated activity timeline (`?companyId=&eventType=&sessionId=`) |

### 3.8 Marketing Campaigns (`/api/campaigns`)
| Method | Endpoint | Auth / Roles | Purpose |
|---|---|---|---|
| `POST` | `/api/campaigns/preview-audience` | `Admin`, `Marketing Manager` | Preview matching companies & contact reach for audience criteria |
| `GET` | `/api/campaigns` | `Admin`, `Marketing Manager`, `Sales Manager` | List/filter/sort campaigns (`?status=&search=&sortBy=createdAt|name|startDate|endDate|status|minimumIntentScore&sortOrder=asc|desc&page=&limit=`) with batched performance metrics |
| `POST` | `/api/campaigns` | `Admin`, `Marketing Manager` | Create campaign and snapshot target companies in `CampaignAccounts` |
| `GET` | `/api/campaigns/:id` | `Admin`, `Marketing Manager`, `Sales Manager` | Campaign details, 5 required analytics KPIs, and `CampaignAccounts` list |
| `PUT` | `/api/campaigns/:id` | `Admin`, `Marketing Manager` | Update campaign status/dates/criteria |
| `POST` | `/api/campaigns/:id/accounts` | `Admin`, `Marketing Manager` | Manually add target `companyIds` to `CampaignAccounts` |
| `POST` | `/api/campaigns/:id/sync-audience` | `Admin`, `Marketing Manager` | Re-sync matching companies into `CampaignAccounts` |
| `DELETE` | `/api/campaigns/:id/accounts/:companyId` | `Admin`, `Marketing Manager` | Remove company from `CampaignAccounts` |
| `POST` | `/api/campaigns/:id/simulate-engagement` | `Admin`, `Marketing Manager` | Record clearly labeled `Demo / Simulated` engagement on a target company |
| `DELETE` | `/api/campaigns/:id` | `Admin`, `Marketing Manager` | Soft-archive campaign |
| `POST` | `/api/campaigns/bulk-archive` | `Admin`, `Marketing Manager` | Bulk soft-archive 1–50 selected campaigns (`{ ids }`) |

### 3.9 Tasks (`/api/tasks`)
| Method | Endpoint | Auth / Roles | Purpose |
|---|---|---|---|
| `GET` | `/api/tasks` | All roles (scoped for Rep / Marketing) | List/filter/sort tasks (`?status=Pending|In Progress|Completed|Overdue&priority=&search=&sortBy=dueAt|createdAt|priority|status|title&sortOrder=asc|desc`) |
| `POST` | `/api/tasks` | All roles | Create task; triggers `TASK_DUE_SOON` if due within 24 hours |
| `PUT` | `/api/tasks/:id` | Owner / Assignee / Manager / Admin | Update task details, due date, priority, status |
| `PATCH` | `/api/tasks/:id/complete` | Owner / Assignee / Manager / Admin | Mark task `Completed` |
| `POST` | `/api/tasks/bulk-complete` | Owner / Assignee / Manager / Admin | Bulk complete 1–50 tasks inside caller scope (`{ ids }`) |
| `DELETE` | `/api/tasks/:id` | Creator / Manager / Admin | Delete task |

### 3.10 Notifications & Analytics
| Method | Endpoint | Auth / Roles | Purpose |
|---|---|---|---|
| `GET` | `/api/notifications` | Authenticated (recipient-isolated) | List user notifications + `unreadCount` (`?unreadOnly=true`) |
| `PATCH` | `/api/notifications/:id/read` | Authenticated (recipient-isolated) | Mark one notification read |
| `PATCH` | `/api/notifications/read-all` | Authenticated | Mark all user notifications read |
| `GET` | `/api/analytics/dashboard` | All roles (role-scoped aggregations) | Returns 8 required KPIs + 6 required chart series + `dateRange` + `generatedAt` from MongoDB (`?range=all|7d|30d|90d|custom&startDate=&endDate=`) |
