# CareerForge CRM

Enterprise-grade **CV Builder & Career Management CRM** engineered with a physically decoupled **Next.js (App Router)** frontend and **Node.js / Express / TypeScript / PostgreSQL / Prisma** backend.

> **Current Phase:** `Phase 7 — Frontend Redux Toolkit & RTK Query Architecture` (typed store, 4 client slices, in-memory access token storage, single-flight cookie refresh mutex, 7 RTK Query API modules, Vitest suite; live PostgreSQL execution pending `DATABASE_URL`).
> Next: Phase 8 — Design System & Shell (awaiting approval).

## Architecture Summary

- **Frontend (`frontend/`)**: Next.js (App Router), TypeScript (`strict`, `noUnusedLocals`, `noUnusedParameters`), Tailwind CSS, shadcn/ui, Redux Toolkit, RTK Query, React Hook Form, Zod, Framer Motion, Lucide React.
- **Backend (`backend/`)**: Node.js, Express.js, TypeScript (`strict`, `noImplicitReturns`, declaration emit), PostgreSQL, Prisma ORM, Zod, JWT Access + Refresh Token Rotation, bcrypt, Helmet, CORS, Rate Limiting, Pino logging.
- **Documentation (`docs/`)**:
  - [ARCHITECTURE.md](./docs/ARCHITECTURE.md) — System design, security model, ADRs, routes, modules
  - [DATABASE.md](./docs/DATABASE.md) — 19-model PostgreSQL/Prisma schema blueprint
  - [API_DOCUMENTATION.md](./docs/API_DOCUMENTATION.md) — REST `/api/v1` contract and endpoint catalog
  - [DEVELOPMENT_GUIDE.md](./docs/DEVELOPMENT_GUIDE.md) — 13-phase roadmap and coding conventions
  - [DEPLOYMENT.md](./docs/DEPLOYMENT.md) — Production topology, env vars, and release checklist

## Workspace Layout

```text
careerforge-crm/
├── frontend/     # Standalone Next.js App Router application
├── backend/      # Standalone Express + Prisma modular MVC API
├── docs/         # Architecture, DB, API, Dev, and Deployment specs
├── .gitignore
├── .prettierrc
├── .prettierignore
├── package.json  # Root workspace runner (concurrently)
└── README.md
```

## Setup & Commands (Run inside `careerforge-crm/`)

- **Prerequisites**: Node.js 20+, PostgreSQL 15+ (Phase 4), npm
- **Environment files**:
  - Copy `frontend/.env.example` → `frontend/.env.local` (`NEXT_PUBLIC_API_URL=http://localhost:5000/api/v1`)
  - Copy `backend/.env.example` → `backend/.env` (`PORT=5000`, `CLIENT_URL=http://localhost:3000`, `DATABASE_URL`, distinct 32+ char `JWT_ACCESS_SECRET` & `JWT_REFRESH_SECRET` for production)
- **Install dependencies sequentially**: `npm --prefix . install && npm --prefix frontend install && npm --prefix backend install`
- **Development**: `npm run dev` | `npm run dev:frontend` | `npm run dev:backend`
- **Typecheck**: `npm run typecheck:frontend` | `npm run typecheck:backend`
- **Lint**: `npm run lint:frontend` | `npm run lint:backend`
- **Format check**: `npm run format:check:frontend` | `npm run format:check:backend`
- **Frontend tests**: `npm --prefix frontend test` (Vitest — Redux store, slices, RTK Query, refresh mutex)
- **Backend tests**: `npm --prefix backend test` (Vitest + Supertest)
- **Production build**: `npm run build:backend` | `NODE_ENV=production npm run build:frontend`

## Security Configuration Highlights

- Zod-validated environment variables at startup (`frontend/src/lib/env.ts`, `backend/src/config/env.ts`).
- Production requires distinct, 32+ character `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET`; dev uses ephemeral in-memory random keys when unset.
- Helmet headers, strict single-origin CORS (`CLIENT_URL`), `trust proxy` in production, `/api` rate limiting, and Pino redaction of tokens, cookies, passwords, and `DATABASE_URL`.
- `.env` and `.env.local` are ignored by Git; production error responses omit stack traces.
- Dependency security (verified via `npm audit`): **0 vulnerabilities** across root, `frontend/`, and `backend/` (`zod@^4.6.7`, `postcss` overridden to `8.5.35`, `prisma`/`@prisma/client` pinned to `6.12.0`).
- OpenAPI 3.0.3 spec (`/api/docs.json`) and Swagger UI (`/api/docs`) are controlled by `ENABLE_SWAGGER` (enabled in dev/test, disabled by default in production).
- PostgreSQL schema (19 models), initial migration SQL, and idempotent 6-template seed (`prisma/seed.ts`) are complete; live migration/seed execution requires configuring `DATABASE_URL`.

