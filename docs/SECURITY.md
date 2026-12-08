# MarketPulse — Security Architecture & Controls (`docs/SECURITY.md`)

**Principle:** Security is enforced server-side across Express middleware, Zod request validators, Mongoose schemas, and Socket.IO handshake authentication. Frontend route guards and role-hidden buttons are usability features only.

---

## 1. Implemented Security Controls

1. **Password Security (`[SOURCE-CORE]`)**
   - Passwords hashed with `bcryptjs` (`BCRYPT_SALT_ROUNDS`, default `12`).
   - `passwordHash` has `select: false` on the Mongoose `User` schema and is stripped in `toJSON` transforms.
   - Password changes verify the current password, hash the new password, and increment `user.tokenVersion` to invalidate older JWTs immediately.

2. **Authentication & Session Strategy (`[APPROVED-DECISION]`)**
   - Signed JWTs (`HS256`) containing `{ sub: userId, role, tokenVersion }` with configurable expiry (`JWT_EXPIRES_IN`, default `7d`).
   - Issued as an `HttpOnly`, `SameSite=Lax`, `Secure` (in production) cookie (`mp_access_token`) so browser JavaScript cannot read or exfiltrate tokens via XSS (`localStorage` is never used for tokens).
   - Also accepts `Authorization: Bearer <token>` headers for non-browser API testing in Postman and automated test suites.
   - State-changing cookie-authenticated requests enforce origin/custom-header (`X-Requested-With` / trusted `Origin`) CSRF protection alongside `SameSite=Lax` and strict CORS origin allowlisting.
   - Disabled accounts (`status === 'Inactive'`) are blocked at both login and JWT verification time.

3. **Role-Based & Resource-Level Authorization (`[SOURCE-CORE]`)**
   - Centralized `requireAuth` and `requireRoles(...roles)` middleware.
   - Service-level ownership checks enforce record scope (e.g., Sales Representatives can access only assigned companies, leads, and tasks; horizontal ID tampering returns `403 FORBIDDEN`).
   - Mass-assignment protection via strict Zod schemas per route (`POST /api/auth/register` never accepts `role`; profile edits never accept `role` or `status`).

4. **Input Validation & NoSQL Injection Prevention**
   - Every route validates `body`, `query`, and `params` through Zod schemas before reaching controllers/services.
   - Recursive request sanitization (`sanitizeInputMiddleware` / `stripUnsafeKeys`) removes keys starting with `$` or containing `.` from `req.body` and `req.query` to block MongoDB operator and path-injection payloads.
   - MongoDB ObjectIds are validated prior to queries (`400 VALIDATION_ERROR` on malformed IDs).
   - Search inputs escape regex metacharacters (`escapeRegex`) to prevent ReDoS and operator injection.
   - Sort and filter fields use strict server-side allowlists (Companies, Contacts, Leads, Campaigns, Tasks).

5. **Rate Limiting, Headers, CORS & Payload Bounds**
   - `helmet()` enabled for HTTP security headers.
   - Strict CORS allowlist (`CLIENT_URL`, `DEMO_SITE_URL`, `CORS_ORIGIN`) with credentials support and a startup production guard rejecting wildcard `*` origins.
   - Body parsers capped at `1mb`.
   - Dedicated rate limiters on global API traffic (`apiRateLimiter`), `/auth/*` (`authRateLimiter`), public `/activities` tracking ingestion (`trackerRateLimiter`), and administrative/file/bulk mutations (`sensitiveWriteRateLimiter`).

6. **Public Demo Website Tracking Trust Boundary**
   - Public activity ingestion (`POST /api/activities`) accepts only allowlisted `eventType` values, bounded `page` strings, sanitized scalar `metadata`, and resolves target companies strictly through approved `demoVisitorKey` associations (never arbitrary unverified company mutations).
   - Unique `idempotencyKey` index prevents replay/duplicate score inflation.

7. **Socket.IO Real-Time Isolation**
   - Handshake middleware authenticates the user's JWT (`HttpOnly` cookie or `auth.token`) and verifies active user status.
   - Server joins the socket exclusively to `user:${user._id}`; clients cannot subscribe to arbitrary rooms.
   - Notifications are persisted to MongoDB with a unique `{ recipientId, dedupeKey }` before emitting.

8. **Structured Logging, Secret Redaction & Operations**
   - Structured JSON logging (`server/src/shared/logger/logger.js`) emits timestamped `http_request` and error telemetry with `requestId` correlation and recursive `redactSensitiveData` masking (`password`, `token`, `authorization`, `cookie`, `JWT_SECRET`, `MONGODB_URI`).
   - All secrets (`MONGODB_URI`, `JWT_SECRET`) live solely in gitignored `.env` files; `.env.example` files contain safe placeholders only.
   - Backup and recovery procedures are documented in [DATABASE_BACKUP_RECOVERY.md](./runbooks/DATABASE_BACKUP_RECOVERY.md).
