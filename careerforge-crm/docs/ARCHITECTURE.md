# CareerForge CRM — Architecture Overview

## 1. High-Level System Architecture

CareerForge CRM is structured as a **physically decoupled two-application monorepo**:

- **`frontend/`**: Independent Next.js (App Router) + TypeScript SPA/SSR client.
- **`backend/`**: Independent Node.js + Express + TypeScript REST API following strict modular MVC.
- **`docs/`**: Central architectural, database, API, development, and deployment specifications.

```text
[ Browser / Client ]
        │
        ▼ HTTPS (JSON REST + HttpOnly Refresh Cookie)
[ frontend/ — Next.js App Router ]
   ├── UI Layer: Tailwind CSS + shadcn/ui + Framer Motion + Lucide React
   ├── Form Layer: React Hook Form + Zod
   ├── Client State: Redux Toolkit (UI/editor preferences only)
   └── Server State: RTK Query (caching, invalidation, retries, auth refresh)
        │
        ▼ REST API (/api/v1/*)
[ backend/ — Express.js Modular MVC ]
   ├── Security & Edge: Helmet, CORS, Rate Limiting, Pino/Winston, Request ID
   ├── Validation & Auth: Zod middleware, JWT Access + Rotating Refresh Tokens
   ├── MVC Modules: Controller -> Service -> Repository -> Mapper
   └── Docs: OpenAPI 3.1 / Swagger UI (/api-docs)
        │
        ▼ Prisma ORM (Parameterized SQL, Connection Pooling)
[ PostgreSQL ]
   └── 19 normalized relational models (UUID PKs, indexes, soft deletes, FKs)
```

## 2. Strict Separation of Concerns

| Layer | Responsibility | Forbidden |
| :--- | :--- | :--- |
| **Frontend UI** | Rendering, accessibility, motion, user interaction | Direct DB access, business rules, secrets |
| **Frontend RTK Query** | API calls, normalized cache, tag invalidation, optimistic updates | Duplicating server entities in Redux slices |
| **Frontend Redux Slices** | Pure UI state (theme, sidebar, active CV editor selection/draft UI) | Fetching data via `useEffect` |
| **Backend Route** | HTTP verb/path binding, middleware ordering (auth -> role -> validate) | Business logic or Prisma calls |
| **Backend Controller** | Parse validated request, call service, format HTTP response | Direct Prisma calls, domain calculations |
| **Backend Service** | Business rules, ownership verification, transactions, orchestration | Express `req`/`res` objects |
| **Backend Repository** | Prisma queries, filtering, pagination, soft-delete scoping | HTTP status codes, response shaping |
| **Backend Mapper** | DB record -> safe API DTO (strips secrets/internal columns) | Side effects or queries |

## 3. Authentication & Security Architecture

- **Password hashing**: `bcrypt` with configurable salt rounds (`>= 12`).
- **Token pair**:
  - Short-lived JWT Access Token (`15m`) sent via `Authorization: Bearer <token>`.
  - Rotating Refresh Token (`7d`) stored hashed in PostgreSQL (`RefreshToken` table) and delivered via `HttpOnly`, `SameSite=Lax` (or `None; Secure` in cross-site production), `Secure` cookie.
- **Rotation & reuse detection**: Each refresh revokes the presented token and issues a new one in the same family; replaying a revoked token revokes the entire token family for that user.
- **Ownership enforcement**: Every user-owned resource query includes `userId` scoping at the service/repository layer.
- **Hardening**: Helmet headers, explicit single-origin CORS allowlist (`CLIENT_URL`, `X-Requested-With` allowed), `trust proxy` enabled in production, tiered rate limiting (stricter on `/auth/*`), Zod validation on `body`/`query`/`params`, centralized error handler with sensitive field redaction (including `set-cookie` and nested credential fields), and startup environment validation via Zod (distinct 32+ char JWT secrets required in production).
- **Dependency baseline (Phase 3.1)**: Next.js `15.5.31` with PostCSS override `8.5.35`, Zod `^4.6.7`, and Prisma/`@prisma/client` pinned to `6.12.0` (`0` audit vulnerabilities across all workspaces; PostgreSQL setup remains pending Phase 4).

## 4. Key Architectural Decisions (ADRs)

| Decision | Choice | Rationale |
| :--- | :--- | :--- |
| Monorepo layout | Separate `frontend/` & `backend/` | Zero shared runtime coupling; independent deploys & scaling |
| API contract | REST (`/api/v1`) + OpenAPI/Swagger | Predictable tooling, RTK Query compatibility, easy testing |
| ORM | Prisma + PostgreSQL | Strong relational integrity, type-safe queries, reproducible migrations |
| Client server state | RTK Query | Built-in caching, tag invalidation, avoids ad-hoc `useEffect` fetching |
| Validation | Zod (shared mental model on both apps) | Single schema grammar for RHF on frontend & request validation on backend |
| CV rendering | Data-driven template registry + A4 print/PDF pipeline | Templates (`Modern Professional`, `Minimal ATS`, `Executive`, `Developer`, `Creative`, `Corporate`) consume one normalized CV DTO |
| Testing | Vitest + Supertest | Fast TS-native unit/integration tests for both frontend and backend |

## 5. Planned Frontend Route Groups

- `(public)/`: Landing page, template gallery, pricing/features overview.
- `(auth)/`: Login, register, forgot/reset password.
- `(dashboard)/`: Main overview, applications pipeline (Kanban & table), companies, interviews, career goals, analytics, settings.
- `cv-builder/`: Dedicated split-pane live editor with drag-and-drop section ordering, A4 preview, template switcher, PDF export/print.
- `career/`: Career roadmap, goals, milestones, saved jobs.

## 6. Backend Module Status (Phase 6)

All 13 backend modules are implemented (`types`, `validation`, `mapper`, `repository`, `service`, `controller`, `routes`, `index.ts`):

1. `auth` — Registration, login, HS256 JWT verification, SHA-256 rotating refresh cookies with reuse detection, sessions, logout/logout-all, password change, `requireRole` RBAC, CSRF protection, per-endpoint rate limits
2. `user` — User account & profile read/update (strips `passwordHash`, `tokenVersion`, `deletedAt`)
3. `cv` — Multi-CV CRUD, duplicate, template switch, section CRUD & transactional reorder
4. `cv-template` — Public data-driven template catalog and categories
5. `career` — Career goals, milestones, progress rollup (transactional recalculation)
6. `job-application` — CRUD, status transitions (Kanban pipeline), filtering, sorting, ownership checks
7. `saved-job` — Bookmarked job postings CRUD, unique `[userId, jobUrl]` conflict guard, company ownership check
8. `company` — Saved companies, contacts, search, pagination, soft delete
9. `interview` — Scheduling, type, notes, validated prep checklist, outcomes, soft delete
10. `skill` — Technical/soft skills scoped to authenticated user
11. `education` — Academic history scoped to authenticated user
12. `experience` — Work history scoped to authenticated user
13. `analytics` — Real Prisma `count`, `groupBy`, and `aggregate` KPIs (no fabricated metrics)

API documentation: OpenAPI 3.0.3 served at `/api/docs.json` and Swagger UI at `/api/docs` (controlled by `ENABLE_SWAGGER`; disabled by default in production).

## 7. Frontend State & RTK Query Architecture (Phase 7)

```text
frontend/src/
├── lib/
│   ├── auth-token.ts        # Module-scoped in-memory access token (never in Redux/Web Storage)
│   └── api-error.ts         # Safe HTTP 400–500 & network error normalizer
├── types/api.ts             # Shared API envelope, pagination, and Prisma-aligned enums
├── components/shared/
│   └── query-state.tsx      # Reusable loading, error/retry, and empty states
└── store/
    ├── index.ts             # makeStore() (SSR-safe per-mount), RootState, AppDispatch, store
    ├── provider.tsx         # Client StoreProvider + RTK Query setupListeners lifecycle
    ├── hooks.ts             # useAppDispatch, useAppSelector, useAppStore
    ├── slices/
    │   ├── authSlice.ts     # Non-sensitive auth user/status only (no tokens)
    │   ├── uiSlice.ts       # Sidebar, collapse, mobile nav, theme preference
    │   ├── cvEditorSlice.ts # Active CV editor UI state, panel, zoom, unsaved flag
    │   └── notificationSlice.ts # Global toast/notification queue
    └── api/
        ├── baseApi.ts       # fetchBaseQuery + credentials + CSRF + single-flight refresh mutex
        ├── authApi.ts       # /auth/* and /users/* (strips accessToken before cache storage)
        ├── cvApi.ts         # /cvs/*, section mutations (optimistic reorder), /cv-templates/*
        ├── careerApi.ts     # /career/progress, /goals, /milestones
        ├── applicationApi.ts# /job-applications/* (filter, sort, pagination, status)
        ├── companyApi.ts    # /companies/*
        ├── interviewApi.ts  # /interviews/* (incl. prepChecklist via PATCH /interviews/:id)
        └── analyticsApi.ts  # /analytics/overview, /cvs, /applications, /interviews, /career
```

### Auth Refresh & Cache Security Flow
1. `login` and `refreshSession` store the short-lived `accessToken` solely in `src/lib/auth-token.ts` module memory and strip it in `transformResponse` so tokens never enter Redux state or DevTools snapshots.
2. Refresh tokens live exclusively in the backend `HttpOnly` cookie (`cf_refresh_token`, path `/api/v1/auth`), sent automatically via `credentials: "include"`.
3. On any `401` outside `/auth/register`, `/auth/login`, `/auth/refresh`, and `/auth/logout`, `baseQueryWithReauth` coalesces concurrent failures behind a single-flight `refreshInFlight` promise calling `POST /auth/refresh` with `X-Requested-With: XMLHttpRequest`, retrying the original request **once** on success.
4. On refresh failure, `logout`, `logoutAll`, or `changePassword`, the client clears the in-memory token, dispatches `clearAuth()`, and resets the RTK Query cache (`baseApi.util.resetApiState()`).

### Cache Tag Matrix
`Auth`, `User`, `Profile`, `Session`, `CV`, `CVSection`, `CVTemplate`, `CareerGoal`, `CareerMilestone`, `Application`, `Company`, `Interview`, `Analytics`. Mutations on CVs, career goals/milestones, applications, companies, and interviews invalidate `Analytics` so dashboard KPIs stay synchronized.

