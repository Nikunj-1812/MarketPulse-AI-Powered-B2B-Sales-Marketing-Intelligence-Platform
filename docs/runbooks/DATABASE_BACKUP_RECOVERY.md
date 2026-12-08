# MarketPulse — MongoDB Backup & Recovery Runbook

> **Status Note:** This document defines practical backup and recovery procedures for MarketPulse. Automated cloud backups are **not** active automatically unless configured in your MongoDB Atlas cluster or host scheduler and verified with a restore drill.

---

## 1. Collections & Critical Data Inventory

MarketPulse persists all application state across 9 MongoDB collections (`marketpulse` database):
1. `users`
2. `companies`
3. `contacts`
4. `leads`
5. `activities`
6. `campaigns`
7. `campaignaccounts`
8. `tasks`
9. `notifications`

---

## 2. Recommended Backup Strategy

### Option A — MongoDB Atlas Managed Backups (Production Recommended)
1. Enable **Cloud Backup** on the production Atlas cluster (M10+ for continuous snapshots, or Atlas Free/Shared scheduled export via `mongodump`).
2. Recommended snapshot policy:
   - Daily snapshots retained for **14 days**.
   - Weekly snapshots retained for **4 weeks**.
3. Store encryption keys and Atlas access behind IAM least-privilege roles.

### Option B — Portable `mongodump` Logical Backups (Atlas Free Tier / Local MongoDB)
Ensure **MongoDB Database Tools** (`mongodump` / `mongorestore`) are installed on the backup host.

**Create compressed backup:**
```powershell
$stamp = Get-Date -Format "yyyy-MM-dd_HHmm"
mongodump --uri="$env:MONGODB_URI" --db="marketpulse" --archive="backups/marketpulse-$stamp.archive.gz" --gzip
```

- Store backup archives outside the Git repository (never commit `.gz` or `.bson` dumps containing user or customer records).
- Encrypt off-host backups at rest.

---

## 3. Recovery & Restore Procedure

### Restoring into a Staging / Verification Database First (Recommended)
Always test a restore into a non-production database before overwriting production:
```powershell
mongorestore --uri="$env:MONGODB_URI" --nsFrom="marketpulse.*" --nsTo="marketpulse_restore_verify.*" --archive="backups/marketpulse-2026-12-08_1900.archive.gz" --gzip --drop
```

### Verification Checklist After Restore
1. Confirm document counts across all 9 collections match expected totals (`mongosh`).
2. Verify unique indexes rebuilt cleanly (`Users.email`, `Activities.idempotencyKey`, `CampaignAccounts.{campaignId,companyId}`, `Notifications.{recipientId,dedupeKey}`).
3. Hit `GET /api/health/ready` and confirm `"status": "ok"` and `"database.state": "connected"`.
4. Sign in with a verified test account and inspect Dashboard KPIs and Company Details.

---

## 4. Recovery Objectives (Educational / Small SaaS Target)

| Metric | Target | Notes |
|---|---|---|
| **RPO (Recovery Point Objective)** | ≤ 24 hours | Daily scheduled `mongodump` or Atlas Cloud Backup snapshot |
| **RTO (Recovery Time Objective)** | ≤ 30 minutes | Restore archive + redeploy/restart Express server |
