# CareerForge CRM — Deployment Plan

> Status: **Updated in Phase 4.** Dependency audits are clean (`0` vulnerabilities); the 19-model Prisma schema, initial migration SQL (`20261222000000_init_careerforge_database`), and idempotent 6-template seed are ready. Live PostgreSQL deployment awaits a configured `DATABASE_URL`; Dockerfiles/CI are scheduled for **Phase 13**.

## 1. Deployment Topology

Because `frontend/` and `backend/` are physically decoupled, each deploys independently:

- **Frontend (`frontend/`)**: Next.js build deployed to Vercel, Cloud Run, or container host (`NODE_ENV=production npm run build`).
- **Backend (`backend/`)**: Compiled Express API (`dist/server.js`) deployed to Cloud Run, Render, Railway, ECS, or VPS behind HTTPS reverse proxy (`trust proxy` enabled in production).
- **Database**: Managed PostgreSQL (Cloud SQL, RDS, Neon, Supabase Postgres) with automated backups and TLS.

## 2. Production Environment Variables

### Backend (`backend/.env` — validated by `src/config/env.ts`)
- `NODE_ENV=production`
- `PORT=5000`
- `DATABASE_URL` (PostgreSQL TLS connection string starting with `postgresql://` or `postgres://`)
- `JWT_ACCESS_SECRET` (required, minimum 32 characters, high-entropy)
- `JWT_REFRESH_SECRET` (required, minimum 32 characters, distinct from `JWT_ACCESS_SECRET`)
- `JWT_ACCESS_EXPIRES_IN` (optional, default `15m`)
- `JWT_REFRESH_EXPIRES_DAYS` (optional, default `7`, range 1–90)
- `JWT_ISSUER` (optional, default `careerforge-crm-api`)
- `JWT_AUDIENCE` (optional, default `careerforge-crm-client`)
- `BCRYPT_SALT_ROUNDS` (optional, default `12`, range 10–15)
- `COOKIE_SAMESITE` (optional, defaults to `strict` in production and `lax` in dev; `Secure` is always enforced in production and whenever `COOKIE_SAMESITE=none`)
- `CLIENT_URL` (exact frontend HTTPS origin, `http://` or `https://`, never `*` with credentials)
- `ENABLE_SWAGGER` (optional, defaults to `false` in production and `true` in dev/test; keep `false` unless explicitly desired)

> Forgot-password and email-verification workflows require adding dedicated hashed token tables and configuring a transactional email provider in a future phase.

### Frontend (`frontend/.env.local` / runtime — validated by `src/lib/env.ts`)
- `NEXT_PUBLIC_API_URL` (HTTPS backend base URL ending in `/api/v1`)

## 3. Release Checklist

1. Back up the production database (`pg_dump`) before running migrations.
2. Run `npx prisma migrate deploy` against production PostgreSQL (never `migrate reset` or `db push`).
3. Run `npx prisma db seed` to seed the 6 canonical `CVTemplate` records idempotently (skips customized templates).
4. Verify `GET /api/v1/health` returns HTTP 200 with `database.connected: true`.
5. Confirm HTTPS, HSTS, Helmet, strict CORS, and `Secure; HttpOnly` refresh cookies.
6. Run backend & frontend test suites and production builds prior to promotion.
7. Confirm zero secrets committed to git or bundled into `NEXT_PUBLIC_*`.
