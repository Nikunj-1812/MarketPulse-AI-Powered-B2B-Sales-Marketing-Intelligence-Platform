# MarketPulse — Database Design (`docs/DATABASE_DESIGN.md`)

**Database:** MongoDB (Atlas or local)  
**ODM:** Mongoose  
**Collections:** Strictly the 9 collections required by `PROJECT DOCUMENTATION.docx.pdf` (`[SOURCE-CORE]`). No unapproved extra collections are introduced.

---

## 1. Collection Inventory & Responsibilities

| # | Collection (`Model`) | Purpose | Lifecycle Policy |
|---|---|---|---|
| 1 | `users` (`User`) | Application accounts, hashed credentials, roles, active status | Soft-deactivated via `status: 'Inactive'`; Admin delete blocked if self |
| 2 | `companies` (`Company`) | Target B2B jewellery business accounts & backend-calculated intent scores | Soft-archived via `isArchived: true, archivedAt` to preserve history |
| 3 | `contacts` (`Contact`) | Stakeholder contacts linked to companies | Hard delete permitted by Admin / Sales Manager; cascades null on Lead `contactId` |
| 4 | `leads` (`Lead`) | Sales opportunities, pipeline stage, value, notes, assignment, follow-ups | Retained for pipeline & conversion analytics; Admin/Sales Manager delete allowed |
| 5 | `activities` (`Activity`) | Validated engagement events from the Jewellery ERP Demo Website | Immutable append-only event log with unique `idempotencyKey` |
| 6 | `campaigns` (`Campaign`) | ABM marketing campaigns and audience filter definitions | Soft-archived via `isArchived: true, archivedAt` |
| 7 | `campaignaccounts` (`CampaignAccount`) | Join collection linking `Campaign` ↔ `Company` target membership | Unique `{ campaignId, companyId }`; removed when unlinked from campaign |
| 8 | `tasks` (`Task`) | Follow-up tasks linked to assignees, companies, and/or leads | Retained on completion; `Overdue` derived when `dueAt < now` & not `Completed` |
| 9 | `notifications` (`Notification`) | Persistent user-scoped notifications delivered via REST & Socket.IO | Retained for history; deduplicated via `{ recipientId, dedupeKey }` |

---

## 2. Field-Level Schemas

### 2.1 `Users`
| Field | Type | Required | Rules / Notes |
|---|---|---|---|
| `name` | String | Yes | Trimmed, 2–100 chars |
| `email` | String | Yes | Unique, lowercase, trimmed, valid email format |
| `passwordHash` | String | Yes | bcrypt hash (`select: false` by default) |
| `role` | String | Yes | Enum: `'Admin'`, `'Sales Manager'`, `'Sales Representative'`, `'Marketing Manager'` |
| `status` | String | Yes | Enum: `'Active'`, `'Inactive'` (default `'Active'`) |
| `phone` | String | No | Optional contact number |
| `jobTitle` | String | No | Optional job title |
| `department` | String | No | Optional department |
| `tokenVersion` | Number | Yes | Default `0`; incremented on password change/deactivation to revoke old JWTs |
| `lastLoginAt` | Date | No | Updated on successful login |
| `createdAt`, `updatedAt` | Date | Auto | Mongoose timestamps |

### 2.2 `Companies`
| Field | Type | Required | Rules / Notes |
|---|---|---|---|
| `name` | String | Yes | Trimmed, 2–160 chars |
| `website` | String | No | Trimmed URL/domain |
| `industry` | String | Yes | Default `'Jewellery'` (e.g., `'Jewellery Manufacturing'`, `'Jewellery Retail'`, `'Jewellery Wholesale'`) |
| `location` | String | Yes | City/Country (e.g., `'Mumbai, India'`, `'Surat, India'`) |
| `employeeCount` | Number | Yes | Integer `>= 1` |
| `annualRevenue` | Number | Yes | Numeric `>= 0` (consistent numeric USD/INR convention; stored in INR) |
| `size` | String | Yes | Enum: `'Small'`, `'Medium'`, `'Large'` |
| `status` | String | Yes | Enum: `'Prospect'`, `'Customer'`, `'Inactive'` (default `'Prospect'`) |
| `intentScore` | Number | Yes | Backend-owned `0–100` (default `0`) |
| `intentLevel` | String | Yes | Backend-owned enum: `'Low'` (0–39), `'Medium'` (40–69), `'High'` (70–100) |
| `intentUpdatedAt` | Date | No | Timestamp of last intent calculation |
| `demoVisitorKey` | String | No | Unique sparse slug used by the Demo ERP Website to bind demo sessions safely |
| `assignedTo` | ObjectId (`User`) | No | Assigned Sales Representative |
| `createdBy` | ObjectId (`User`) | No | Creator user reference |
| `isArchived` | Boolean | Yes | Default `false` |
| `archivedAt` | Date | No | Populated when archived |
| `createdAt`, `updatedAt` | Date | Auto | Mongoose timestamps |

### 2.3 `Contacts`
| Field | Type | Required | Rules / Notes |
|---|---|---|---|
| `firstName` | String | Yes | Trimmed, 1–80 chars |
| `lastName` | String | Yes | Trimmed, 1–80 chars |
| `email` | String | Yes | Lowercase, trimmed, valid email |
| `phone` | String | No | Trimmed phone string |
| `designation` | String | Yes | Job title (e.g., `'Managing Director'`, `'IT Head'`) |
| `companyId` | ObjectId (`Company`) | Yes | Parent company reference |
| `createdBy` | ObjectId (`User`) | No | Creator user reference |
| `createdAt`, `updatedAt` | Date | Auto | Mongoose timestamps |

### 2.4 `Leads`
| Field | Type | Required | Rules / Notes |
|---|---|---|---|
| `title` | String | Yes | Opportunity summary (e.g., `'Multi-Branch Retail ERP Rollout'`) |
| `companyId` | ObjectId (`Company`) | Yes | Target company reference |
| `contactId` | ObjectId (`Contact`) | No | Optional primary contact reference |
| `assignedTo` | ObjectId (`User`) | No | Assigned Sales Representative |
| `createdBy` | ObjectId (`User`) | No | Creator user reference (null if created via public demo enquiry) |
| `campaignId` | ObjectId (`Campaign`) | No | Optional campaign attribution |
| `source` | String | Yes | Enum: `'Website Enquiry'`, `'Outbound Sales'`, `'Campaign'`, `'Referral'`, `'Direct'` |
| `status` | String | Yes | Enum: `'New'`, `'Contacted'`, `'Qualified'`, `'Proposal'`, `'Negotiation'`, `'Converted'`, `'Lost'` |
| `estimatedValue` | Number | Yes | Numeric `>= 0` (used for Revenue Pipeline aggregation) |
| `notes` | Array<Subdoc> | No | Bounded list of `{ content, authorId, authorName, createdAt }` |
| `followUpAt` | Date | No | Next scheduled follow-up timestamp |
| `convertedAt` | Date | No | Set automatically when `status` transitions to `'Converted'` |
| `lostReason` | String | No | Optional reason when `status === 'Lost'` |
| `createdAt`, `updatedAt` | Date | Auto | Mongoose timestamps |

### 2.5 `Activities`
| Field | Type | Required | Rules / Notes |
|---|---|---|---|
| `companyId` | ObjectId (`Company`) | Yes | Resolved via approved demo association (`demoVisitorKey`) or authenticated action |
| `visitorId` | String | Yes | Demo visitor identifier |
| `sessionId` | String | Yes | Demo browser session identifier |
| `eventType` | String | Yes | Enum: `'HOMEPAGE_VISIT'`, `'PRODUCT_PAGE_VISIT'`, `'PRICING_PAGE_VISIT'`, `'BROCHURE_DOWNLOAD'`, `'CONTACT_FORM_SUBMISSION'`, `'REPEATED_VISIT'` |
| `page` | String | Yes | Path visited (e.g., `'/'`, `'/product'`, `'/pricing'`, `'/contact'`, `'/brochure'`) |
| `pointsAwarded` | Number | Yes | Base points awarded by scoring service (`0–30`) |
| `repeatBonusAwarded` | Number | Yes | `+10` if this event qualified as a repeat-visit session bonus, else `0` |
| `scoringNote` | String | No | Human-readable explanation for score breakdown |
| `idempotencyKey` | String | Yes | Unique client/server event ID preventing duplicate ingestion |
| `isSimulated` | Boolean | Yes | Default `true` (labels educational/demo website tracking clearly) |
| `metadata` | Object | No | Validated scalar metadata (brochure name, enquiry summary, campaign ref) |
| `occurredAt` | Date | Yes | Event timestamp (defaults to server receipt time) |
| `createdAt`, `updatedAt` | Date | Auto | Mongoose timestamps |

### 2.6 `Campaigns`
| Field | Type | Required | Rules / Notes |
|---|---|---|---|
| `name` | String | Yes | Trimmed campaign title |
| `description` | String | Yes | Campaign objective |
| `targetIndustry` | String | No | Audience industry filter (empty = all) |
| `targetLocation` | String | No | Audience location substring/country filter (empty = all) |
| `minimumIntentScore` | Number | Yes | `0–100` (default `0`) |
| `targetSizes` | Array<String> | No | Subset of `['Small', 'Medium', 'Large']` |
| `targetConversions` | Number | Yes | Integer `>= 1` (default `3`; threshold for `CAMPAIGN_TARGET_REACHED`) |
| `startDate` | Date | Yes | Campaign start date |
| `endDate` | Date | Yes | Campaign end date (`>= startDate`) |
| `status` | String | Yes | Enum: `'Draft'`, `'Active'`, `'Completed'` |
| `createdBy` | ObjectId (`User`) | Yes | Marketing Manager / Admin creator |
| `isArchived` | Boolean | Yes | Default `false` |
| `archivedAt` | Date | No | Populated when archived |
| `createdAt`, `updatedAt` | Date | Auto | Mongoose timestamps |

### 2.7 `CampaignAccounts`
| Field | Type | Required | Rules / Notes |
|---|---|---|---|
| `campaignId` | ObjectId (`Campaign`) | Yes | Campaign reference |
| `companyId` | ObjectId (`Company`) | Yes | Targeted company reference |
| `addedBy` | ObjectId (`User`) | No | User who synced/added the account |
| `selectionMode` | String | Yes | Enum: `'Criteria Match'`, `'Manual'` |
| `intentScoreAtEntry` | Number | Yes | Snapshot of `company.intentScore` when added |
| `simulatedTouches` | Number | Yes | Default `0` (explicitly labeled Demo / Simulated engagement counter) |
| `createdAt`, `updatedAt` | Date | Auto | Mongoose timestamps |

### 2.8 `Tasks`
| Field | Type | Required | Rules / Notes |
|---|---|---|---|
| `title` | String | Yes | Trimmed task summary |
| `description` | String | No | Optional task notes |
| `assignedTo` | ObjectId (`User`) | Yes | Responsible user |
| `createdBy` | ObjectId (`User`) | Yes | Task creator |
| `companyId` | ObjectId (`Company`) | No | Optional related company |
| `leadId` | ObjectId (`Lead`) | No | Optional related lead |
| `priority` | String | Yes | Enum: `'Low'`, `'Medium'`, `'High'` (default `'Medium'`) |
| `dueAt` | Date | Yes | Due timestamp |
| `status` | String | Yes | Stored workflow state: `'Pending'`, `'In Progress'`, `'Completed'` (and `'Overdue'` derived whenever `status !== 'Completed' && dueAt < now`) |
| `completedAt` | Date | No | Populated when marked `'Completed'` |
| `createdAt`, `updatedAt` | Date | Auto | Mongoose timestamps |

### 2.9 `Notifications`
| Field | Type | Required | Rules / Notes |
|---|---|---|---|
| `recipientId` | ObjectId (`User`) | Yes | Authenticated user who owns the notification |
| `type` | String | Yes | Enum: `'HIGH_INTENT_COMPANY'`, `'LEAD_ASSIGNED'`, `'TASK_DUE_SOON'`, `'LEAD_STATUS_CHANGED'`, `'CAMPAIGN_TARGET_REACHED'` |
| `title` | String | Yes | Short notification heading |
| `message` | String | Yes | Actionable notification description |
| `relatedEntityType` | String | No | `'Company'`, `'Lead'`, `'Task'`, `'Campaign'`, or `null` |
| `relatedEntityId` | ObjectId | No | Linked entity ID for UI navigation |
| `isRead` | Boolean | Yes | Default `false` |
| `readAt` | Date | No | Populated when marked read |
| `dedupeKey` | String | Yes | Deterministic event key preventing duplicate alerts per recipient |
| `createdAt`, `updatedAt` | Date | Auto | Mongoose timestamps |

---

## 3. Index Plan & Rationale

| Collection | Index | Rationale |
|---|---|---|
| `Users` | `{ email: 1 }` (unique) | Fast login lookup and duplicate-account prevention |
| `Users` | `{ role: 1, status: 1 }` | Filtering active Sales Representatives for assignments |
| `Companies` | `{ isArchived: 1, intentScore: -1 }` | Default prioritized ABM account list sorted by buying intent |
| `Companies` | `{ isArchived: 1, annualRevenue: -1 }` | Revenue sorting requirement |
| `Companies` | `{ isArchived: 1, industry: 1, status: 1, size: 1 }` | Multi-filter company queries and campaign audience matching |
| `Companies` | `{ isArchived: 1, location: 1, status: 1 }` | Location + status filtered account listings |
| `Companies` | `{ name: 1, industry: 1 }` | Alphabetical sorting and industry grouping |
| `Companies` | `{ assignedTo: 1, isArchived: 1 }` | Sales Representative scoped account queries |
| `Companies` | `{ demoVisitorKey: 1 }` (unique, sparse) | Fast lookup when ingesting Demo ERP Website events |
| `Contacts` | `{ companyId: 1, createdAt: -1 }` | Company Details contacts tab and campaign contact counts |
| `Contacts` | `{ email: 1 }` | Contact search and enquiry email matching |
| `Leads` | `{ assignedTo: 1, status: 1 }` | Sales Representative pipeline view and rep performance chart |
| `Leads` | `{ companyId: 1, status: 1 }` | Company workspace leads & campaign conversion aggregation |
| `Leads` | `{ createdAt: -1 }` | Monthly lead generation aggregation |
| `Activities` | `{ idempotencyKey: 1 }` (unique) | Guarantees idempotent event ingestion and prevents double scoring |
| `Activities` | `{ companyId: 1, occurredAt: -1 }` | Company activity timeline & deterministic score recalculation |
| `Activities` | `{ companyId: 1, eventType: 1, occurredAt: -1 }` | Filtered activity queries by company + event type |
| `Campaigns` | `{ isArchived: 1, status: 1, startDate: -1, endDate: -1 }` | Active campaign KPI, date window queries, and campaign listing |
| `CampaignAccounts` | `{ campaignId: 1, companyId: 1 }` (unique) | Prevents duplicate company membership in a campaign |
| `CampaignAccounts` | `{ companyId: 1 }` | Reverse lookup of campaigns targeting a specific company |
| `Tasks` | `{ assignedTo: 1, status: 1, dueAt: 1 }` | Pending and overdue task views per user |
| `Notifications` | `{ recipientId: 1, createdAt: -1 }` | Paginated notification feed per user |
| `Notifications` | `{ recipientId: 1, isRead: 1 }` | Unread badge count |
| `Notifications` | `{ recipientId: 1, dedupeKey: 1 }` (unique) | Prevents duplicate notifications on retries or repeated checks |
