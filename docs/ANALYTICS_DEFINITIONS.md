# MarketPulse — Analytics & KPI Definitions (`docs/ANALYTICS_DEFINITIONS.md`)

**Rule:** Every dashboard KPI, chart series, and campaign performance number is computed on the backend from live MongoDB records using Mongoose / MongoDB aggregation pipelines. No hardcoded metrics or invented comparison trends are displayed.

---

## 1. Role Scope Applied Before Aggregation

| Role | Company Scope | Lead Scope | Campaign Scope |
|---|---|---|---|
| **Admin** | All active (`isArchived: false`) companies | All leads | All active/non-archived campaigns |
| **Sales Manager** | All active companies | All leads | All non-archived campaigns |
| **Sales Representative** | Assigned companies (`assignedTo == user._id` or linked to user's leads) | Assigned leads (`assignedTo == user._id`) | Active campaigns count (summary context) |
| **Marketing Manager** | All active companies | All leads (read-only conversion attribution) | All non-archived campaigns |

---

## 2. Dashboard KPI Definitions (`GET /api/analytics/dashboard`)

| KPI | Formula | Denominator / Edge Case | Unit |
|---|---|---|---|
| **Total Companies** | `count(Companies where isArchived == false)` within role scope | `0` if empty | Count |
| **Total Contacts** | `count(Contacts where companyId in scopedCompanies)` | `0` if empty | Count |
| **Total Leads** | `count(Leads)` within role scope | `0` if empty | Count |
| **High-Intent Accounts** | `count(Companies where isArchived == false && intentScore >= 70)` within role scope | `0` if empty | Count |
| **Active Campaigns** | `count(Campaigns where isArchived == false && status == 'Active')` | `0` if empty | Count |
| **Converted Leads** | `count(Leads where status == 'Converted')` within role scope | `0` if empty | Count |
| **Conversion Rate** | `round((Converted Leads / Total Leads) * 100, 1)` | Returns `0` when `Total Leads == 0` | `%` |
| **Revenue Pipeline** | `sum(Leads.estimatedValue where status in ['New','Contacted','Qualified','Proposal','Negotiation'])` | Excludes `Converted` and `Lost` leads; returns `0` if empty | INR (`₹`) |

*(Closed-won revenue `sum(estimatedValue where status == 'Converted')` is also returned as supplementary context `convertedRevenue` so open pipeline is never confused with closed revenue.)*

---

## 3. Six Required Dashboard Charts

1. **Leads by Status (`leadsByStatus`)**
   - **Pipeline:** `$match` (role scope) → `$group` by `$status` with `{ count: { $sum: 1 }, totalValue: { $sum: '$estimatedValue' } }`.
   - **Order:** Normalized across all 7 required stages (`New`, `Contacted`, `Qualified`, `Proposal`, `Negotiation`, `Converted`, `Lost`) so zero-count stages are still explicit.
2. **Companies by Industry (`companiesByIndustry`)**
   - **Pipeline:** `$match` (`isArchived: false` + role scope) → `$group` by `$industry` with `{ count: { $sum: 1 }, avgIntentScore: { $avg: '$intentScore' } }` → `$sort` `{ count: -1 }`.
3. **Monthly Lead Generation (`monthlyLeadGeneration`)**
   - **Pipeline:** `$match` (role scope, last 6–12 UTC calendar months) → `$group` by `{ year: { $year: '$createdAt' }, month: { $month: '$createdAt' } }` counting `totalCreated` and `convertedCount` → `$sort` chronologically.
4. **Campaign Performance (`campaignPerformance`)**
   - **Pipeline:** Joins `Campaigns` (`isArchived: false`) with `CampaignAccounts`, `Contacts`, `Activities` (`CONTACT_FORM_SUBMISSION`), and `Leads` (`Converted`) for targeted companies to return `{ campaignId, name, status, targetedCompanies, targetedContacts, enquiries, convertedLeads, conversionRate }`.
5. **High-Intent Companies (`highIntentCompanies`)**
   - **Query/Pipeline:** Active scoped companies with `intentScore >= 40` (prioritizing `High` `>= 70`, top 8 sorted by `{ intentScore: -1, annualRevenue: -1 }`), returning `{ _id, name, industry, location, intentScore, intentLevel, status }`.
6. **Sales Representative Performance (`salesRepPerformance`)**
   - **Pipeline:** Aggregates `Leads` grouped by `assignedTo` joined (`$lookup`) with `Users` (`role: 'Sales Representative'`), calculating `{ repId, name, totalLeads, openLeads, convertedLeads, conversionRate, pipelineValue, wonValue }`.

---

## 4. Campaign Detail Analytics (`GET /api/campaigns/:id`)

For a specific campaign with target company set $T = \{ \text{companyId} \in \text{CampaignAccounts}(\text{campaignId}) \}$:
- **Total Targeted Companies:** $|T|$
- **Total Contacts Targeted:** `count(Contacts where companyId in T)`
- **Number of Enquiries:** `count(Activities where companyId in T && eventType == 'CONTACT_FORM_SUBMISSION' && occurredAt >= campaign.startDate)` plus leads explicitly attributed to `campaignId` with `source == 'Website Enquiry'` (deduplicated per event/enquiry).
- **Number of Converted Leads:** `count(Leads where status == 'Converted' && (campaignId == campaign._id || companyId in T))`
- **Campaign Conversion Rate:** `round((Converted Leads / Targeted Companies) * 100, 1)` (also surfaces enquiry-to-conversion context when enquiries > 0; returns `0%` when $|T| = 0$).
