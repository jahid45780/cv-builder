# CareerForge CRM — Development Guide & Roadmap

## 1. Current Status

- **Completed**: Phase 1–4 (Architecture, app init, hardening, 19-model PostgreSQL Prisma schema + migration SQL + seed), Phase 5 & 5.1 (12 domain MVC modules + OpenAPI 3.0.3/Swagger UI), Phase 6 (Auth, JWT HS256, rotating refresh cookies, reuse detection, RBAC, CSRF, rate limits), Phase 7 (Frontend Redux Toolkit store, 4 client slices, RTK Query `baseApi` with single-flight refresh mutex, 7 domain API modules, Vitest suite).
- **Next**: Phase 8 — Design System & Shell (live PostgreSQL CRUD verification pending `DATABASE_URL`).

## 2. 13-Phase Execution Roadmap

| Phase | Milestone | Deliverable |
| :---: | :--- | :--- |
| 1 | Architecture & Structure | Complete `careerforge-crm/` tree, ADRs, DB/API docs *(done)* |
| 2 | App Initialization | Independent `frontend/` & `backend/` manifests and dependencies *(done)* |
| 3 / 3.1 | Tooling, Audit & Hardening | Strict TS, ESLint, Prettier, Zod v4, PostCSS 8.5.35 override, Prisma 6.12.0, HTTP smoke checks *(done)* |
| 4 | Database & Prisma | 19-model `schema.prisma`, initial migration SQL, 6-template idempotent seed *(done — live DB pending)* |
| 5 / 5.1 | Backend MVC & Docs | 12 modular MVC API modules (incl. `saved-job`), OpenAPI 3.0.3 + Swagger UI, Vitest + Supertest suite *(done — live DB pending)* |
| 6 | Auth & Security | bcrypt, HS256 JWT + rotating refresh cookies, reuse detection, sessions, RBAC, CSRF, rate limits *(done — live DB pending)* |
| 7 | Frontend State Layer | Redux Toolkit store, 4 slices, RTK Query `baseApi` + single-flight refresh + 7 API modules, Vitest suite *(done)* |
| 8 | Design System & Shell | Theme tokens (light/dark, indigo/violet), responsive sidebar, dashboard KPIs |
| 9 | CV Builder & PDF | Multi-CV manager, live split editor, DnD section order, 6 templates, A4 PDF/print |
| 10 | Career CRM | Job applications CRUD, Kanban pipeline, companies, interviews, goals & analytics |
| 11 | Full Integration | End-to-end frontend <-> backend wiring, zero mock APIs, error & empty states |
| 12 | Testing & QA | End-to-end & integration test expansion, production build verification |
| 13 | Docs & Deployment | Final README, env guides, Docker/cloud deployment checklist |

## 3. Coding Standards

- TypeScript `strict: true`, `noUnusedLocals`, `noUnusedParameters`, `noFallthroughCasesInSwitch` everywhere; avoid `any` (ESLint error).
- Backend enforces `no-console` (use Pino logger), `consistent-type-imports`, and `noImplicitReturns`.
- Formatting is standardized with Prettier (`printWidth: 100`, `tabWidth: 2`, `semi: true`, `singleQuote: false`, `trailingComma: "es5"`, `endOfLine: "lf"`).
- Backend modules always follow: `controller`, `service`, `repository`, `routes`, `validation`, `types`, `mapper`.
- Frontend server communication goes exclusively through RTK Query (`src/store/api/*`).
- Keep client Redux slices strictly for UI state (theme, sidebar, editor UI flags).
- Validate all inputs and environment variables at boundaries with Zod.
- Every resource mutation enforces authenticated ownership (`userId`).

## 4. Workspace Commands (Run inside `careerforge-crm/`)

```bash
# Development
npm run dev
npm run dev:frontend
npm run dev:backend

# Quality gates
npm run typecheck:frontend && npm run typecheck:backend
npm run lint:frontend && npm run lint:backend
npm run format:check:frontend && npm run format:check:backend

# Production builds
npm run build:backend
NODE_ENV=production npm run build:frontend

# Tests (Vitest)
npm --prefix frontend test
npm --prefix backend test

# Database (Phase 4)
npm --prefix backend run prisma:generate
npm --prefix backend run prisma:migrate
npm --prefix backend run prisma:seed
```

