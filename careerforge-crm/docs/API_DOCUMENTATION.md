# CareerForge CRM — REST API Specification (Phase 6)

> Status: **Phase 6 Authentication, Authorization & Advanced Security Implemented.** All 13 backend modules (including `auth`) are mounted under `/api/v1`. Interactive Swagger UI is served at **`/api/docs`** and the OpenAPI 3.0.3 JSON specification at **`/api/docs.json`** (enabled in development/test, disabled by default in production unless `ENABLE_SWAGGER=true`). Forgot-password and email-verification remain deferred pending dedicated token schema and email provider configuration.

## 1. Base Conventions

- **Base URL**: `/api/v1`
- **Documentation**: `GET /api/docs` (Swagger UI), `GET /api/docs.json` (OpenAPI 3.0.3 JSON)
- **Content-Type**: `application/json`
- **Request Tracing**: `X-Request-Id` UUID header echoed or generated on every response
- **Authentication**:
  - Access JWT (`HS256`, default `15m`) passed via `Authorization: Bearer <accessToken>`
  - Rotating refresh token stored hashed (SHA-256) in PostgreSQL and delivered via `HttpOnly` cookie `cf_refresh_token` (`Path=/api/v1/auth`)
  - Never trusts client-supplied `x-user-id`, query parameters, or body fields for identity
- **Success Envelope**:

```json
{
  "success": true,
  "message": "Operation completed",
  "data": {},
  "meta": null
}
```

When paginated, `meta` is:

```json
{
  "page": 1,
  "limit": 20,
  "total": 42,
  "totalPages": 3,
  "hasNextPage": true,
  "hasPreviousPage": false
}
```

- **Error Envelope**:

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid request payload",
    "details": {}
  }
}
```

## 2. Implemented Route Groups (`/api/v1`)

| Module | Base Path | Auth | Endpoints |
| :--- | :--- | :---: | :--- |
| Health | `/health` | Public | `GET /` (reports app liveness and honest DB status) |
| Auth | `/auth` | Mixed | `POST /register` (10/h), `POST /login` (10/15m), `POST /refresh` (CSRF, 30/15m), `POST /logout` (CSRF), `POST /logout-all` (Bearer), `GET /me` (Bearer), `PATCH /change-password` (Bearer, 5/15m), `GET /sessions` (Bearer), `DELETE /sessions/:id` (Bearer) |
| CV Templates | `/cv-templates` | Public | `GET /`, `GET /categories`, `GET /:idOrKey` |
| User | `/users` | Protected | `GET /me`, `PATCH /me`, `GET /profile`, `PUT /profile` |
| CV | `/cvs` | Protected | `GET /`, `POST /`, `GET /:id`, `PATCH /:id`, `DELETE /:id`, `POST /:id/duplicate`, `PATCH /:id/template`, `POST /:id/sections`, `PATCH /:id/sections/reorder`, `PATCH /:id/sections/:sectionId`, `DELETE /:id/sections/:sectionId` |
| Skills | `/skills` | Protected | `GET /`, `POST /`, `PATCH /:id`, `DELETE /:id` |
| Education | `/education` | Protected | `GET /`, `POST /`, `PATCH /:id`, `DELETE /:id` |
| Experience | `/experiences` | Protected | `GET /`, `POST /`, `PATCH /:id`, `DELETE /:id` |
| Companies | `/companies` | Protected | `GET /`, `POST /`, `GET /:id`, `PATCH /:id`, `DELETE /:id` |
| Job Applications | `/job-applications` | Protected | `GET /`, `POST /`, `GET /:id`, `PATCH /:id`, `PATCH /:id/status`, `DELETE /:id` |
| Saved Jobs | `/saved-jobs` | Protected | `GET /`, `POST /`, `GET /:id`, `PATCH /:id`, `DELETE /:id` |
| Interviews | `/interviews` | Protected | `GET /`, `POST /`, `GET /:id`, `PATCH /:id`, `DELETE /:id` |
| Career | `/career` | Protected | `GET /progress`, `GET /goals`, `POST /goals`, `GET /goals/:id`, `PATCH /goals/:id`, `DELETE /goals/:id`, `GET /goals/:goalId/milestones`, `POST /milestones`, `PATCH /milestones/:id`, `DELETE /milestones/:id` |
| Analytics | `/analytics` | Protected | `GET /overview`, `GET /cvs`, `GET /applications`, `GET /interviews`, `GET /career` |

## 3. Query Parameters & Validation Rules

- **Pagination**: `page` (int >= 1, default `1`), `limit` (int 1–100, default `20`).
- **Companies**: `search` (name/industry/location), `industry`.
- **Job Applications**: `status` (`ApplicationStatus`), `companyId` (UUID), `employmentType`, `search`, `sortBy` (`createdAt` | `updatedAt` | `appliedAt` | `positionOrder`), `sortOrder` (`asc` | `desc`). Enforces `salaryMin <= salaryMax` and 3-letter ISO `salaryCurrency`.
- **Saved Jobs**: `companyId` (UUID, verified owned), `employmentType`, `source`, `search` (companyName/jobTitle/location/source), `sortBy` (`createdAt` | `updatedAt` | `companyName` | `jobTitle`), `sortOrder` (`asc` | `desc`). Enforces `salaryMin <= salaryMax`, 3-letter ISO `salaryCurrency`, and unique `[userId, jobUrl]` (`409` on duplicate).
- **Interviews**: `jobApplicationId` (UUID), `outcome` (`InterviewOutcome`), `type` (`InterviewType`), `upcoming` (`"true"` | `"false"`). Prep checklist items validate `{ label, completed }`.
- **Career Goals**: `status` (`GoalStatus`), `category`. Creating, toggling, or deleting milestones atomically recalculates parent goal `progressPercent`, `status`, and `completedAt` inside a Prisma transaction.
- **Analytics**: `days` (int 1–365, default `30`) on `GET /analytics/applications`. All metrics are computed from real Prisma `count`, `groupBy`, and `aggregate` queries.
- **URL Safety**: All external URL fields (`website`, `jobUrl`, `meetingUrl`, etc.) accept only `http://` or `https://`.
- **Error Mapping**: Zod validation → `400`; invalid JSON → `400`; unauthenticated/invalid/expired/revoked token → `401`; forbidden role/CSRF → `403`; missing/foreign resource → `404`; Prisma `P2002` → `409`, `P2025` → `404`, `P2003` → `400`, `P2022`/init errors → `503`; rate limit → `429`.

## 4. Authentication, Sessions, CSRF & RBAC

- **Password Policy**: 10–128 chars with uppercase, lowercase, number, and special character; hashed with `bcrypt` (`BCRYPT_SALT_ROUNDS`, default `12`).
- **Refresh Rotation & Reuse Detection**: Every `/auth/refresh` atomically rotates the refresh token inside a Prisma transaction using a conditional `updateMany({ where: { id, revokedAt: null } })`. Presenting an already-revoked token or losing a concurrent rotation race revokes the entire `familyId` and logs a security event without exposing tokens.
- **Logout vs Logout-All**:
  - `POST /auth/logout` revokes only the current refresh-token session and clears the cookie. Already-issued access JWTs remain valid only until their short expiration (`JWT_ACCESS_EXPIRES_IN`, default `15m`).
  - `POST /auth/logout-all` and `PATCH /auth/change-password` revoke all active refresh sessions **and** increment `User.tokenVersion`, causing the DB-backed access-token middleware to reject previously issued access JWTs immediately.
- **CSRF Defense**: `POST /auth/refresh` and `POST /auth/logout` enforce exact `Origin` (or `Referer`) match against `CLIENT_URL` when sent, plus require the non-simple `X-Requested-With` header.
- **Role Matrix (`UserRole`)**:
  - `USER`: Standard account assigned on public registration; full CRUD strictly scoped to own resources.
  - `ADMIN`: Available via `requireRole("ADMIN")` for future administrative endpoints. Public registration uses `.strict()` Zod validation and hardcodes `role: "USER"`. No hardcoded admin account is created.
- **Deferred Workflows (Schema/Provider Gap)**:
  - **Forgot Password** and **Email Verification** are intentionally deferred because the existing Prisma schema has no dedicated hashed reset/verification token table and no email provider is configured. Adding them requires explicit schema approval and an SMTP/transactional email provider.

## 5. Frontend RTK Query Integration Mapping (Phase 7)

| Frontend API Module | Integrated Backend Routes | Notes / Known Gaps |
| :--- | :--- | :--- |
| `authApi.ts` | `/auth/register`, `/auth/login`, `/auth/refresh`, `/auth/logout`, `/auth/logout-all`, `/auth/me`, `/auth/change-password`, `/auth/sessions`, `/auth/sessions/:id`, `/users/me`, `/users/profile` | Sends `X-Requested-With: XMLHttpRequest` on `/refresh` & `/logout`; strips `accessToken` into module memory |
| `cvApi.ts` | `/cvs/*`, `/cvs/:id/duplicate`, `/cvs/:id/template`, `/cvs/:id/sections/*`, `/cv-templates/*` | No standalone `GET /cvs/:id/sections` endpoint; sections are returned nested inside `GET /cvs/:id` |
| `careerApi.ts` | `/career/progress`, `/career/goals/*`, `/career/goals/:goalId/milestones`, `/career/milestones/*` | Invalidates `CareerGoal`, `CareerMilestone`, and `Analytics` |
| `applicationApi.ts` | `/job-applications/*`, `/job-applications/:id/status` | Supports exact `ApplicationStatus` enum (`WISHLIST`, `APPLIED`, `ASSESSMENT`, `INTERVIEW`, `OFFER`, `REJECTED`, `WITHDRAWN`) |
| `companyApi.ts` | `/companies/*` | Update/delete also invalidate `Application` list cache |
| `interviewApi.ts` | `/interviews/*` | `updateInterviewPrepChecklist` targets `PATCH /interviews/:id` with `{ prepChecklist }` (no separate sub-route) |
| `analyticsApi.ts` | `/analytics/overview`, `/analytics/cvs`, `/analytics/applications`, `/analytics/interviews`, `/analytics/career` | Supports `?days=1..365` on `/analytics/applications`; zero fabricated fallback metrics |

