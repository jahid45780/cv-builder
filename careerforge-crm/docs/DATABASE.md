# CareerForge CRM — Database Architecture (PostgreSQL + Prisma)

> Status: **Phase 4 Implemented (Schema, Prisma Client, Migration SQL, and Seed Script ready).**
> Live PostgreSQL execution (`migrate deploy` / `seed`) is **pending** a configured `DATABASE_URL`.

## 1. Global Schema Conventions

- **Engine**: PostgreSQL (15+)
- **ORM**: Prisma ORM `6.12.0` (`@prisma/client` `6.12.0`)
- **Primary Keys**: `UUID` (`@id @default(uuid()) @db.Uuid`)
- **Timestamps**: `createdAt DateTime @default(now())`, `updatedAt DateTime @updatedAt` (`ActivityLog` is append-only with `createdAt` only)
- **Soft Deletion**: `deletedAt DateTime?` on `User`, `CV`, `Company`, `JobApplication`, `Interview`, and `CareerGoal`
- **Naming**: PascalCase Prisma models, snake_case PostgreSQL tables/columns via `@@map` / `@map`
- **Security**: Passwords stored solely as `passwordHash`; refresh tokens stored solely as `tokenHash` with `familyId`, `expiresAt`, `revokedAt`, and `replacedByTokenId`

## 2. Implemented Models (19)

| # | Model (Table) | Ownership | Key Constraints & Indexes | Deletion Policy |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `User` (`users`) | Root | Unique `email`; idx `[role]`, `[isActive]`, `[deletedAt]` | Soft delete preferred; hard delete cascades user-owned records |
| 2 | `UserProfile` (`user_profiles`) | 1:1 `User` | Unique `userId` | `Cascade` on `User` delete |
| 3 | `CVTemplate` (`cv_templates`) | System | Unique `key`; idx `[isActive, displayOrder]`, `[category]` | Protected (`Restrict` from `CV`) |
| 4 | `CV` (`cvs`) | N:1 `User` | Unique `[userId, slug]`; idx `[userId, status]`, `[userId, isDefault]`, `[templateId]`, `[deletedAt]` | `Cascade` from `User`; `Restrict` from `CVTemplate` |
| 5 | `CVSection` (`cv_sections`) | N:1 `CV` | Idx `[cvId, displayOrder]`, `[cvId, type]` | `Cascade` from `CV` |
| 6 | `Education` (`educations`) | N:1 `User` | Idx `[userId, startDate]`, `[userId, displayOrder]` | `Cascade` from `User` |
| 7 | `WorkExperience` (`work_experiences`) | N:1 `User` | Idx `[userId, startDate]`, `[userId, displayOrder]` | `Cascade` from `User` |
| 8 | `Skill` (`skills`) | N:1 `User` | Unique `[userId, name, category]`; idx `[userId, category]` | `Cascade` from `User` |
| 9 | `Certification` (`certifications`) | N:1 `User` | Idx `[userId, issueDate]` | `Cascade` from `User` |
| 10 | `Project` (`projects`) | N:1 `User` | Idx `[userId, displayOrder]` | `Cascade` from `User` |
| 11 | `Language` (`languages`) | N:1 `User` | Unique `[userId, name]`; idx `[userId, displayOrder]` | `Cascade` from `User` |
| 12 | `Company` (`companies`) | N:1 `User` | Unique `[userId, name]`; idx `[userId, industry]`, `[deletedAt]` | `Cascade` from `User` |
| 13 | `JobApplication` (`job_applications`) | N:1 `User` | Idx `[userId, status, positionOrder]`, `[userId, appliedAt]`, `[userId, createdAt]`, `[companyId]`, `[cvId]`, `[deletedAt]` | `Cascade` from `User`; `SetNull` from `Company` & `CV` |
| 14 | `Interview` (`interviews`) | N:1 `User`, `JobApplication` | Idx `[userId, scheduledAt]`, `[jobApplicationId, scheduledAt]`, `[userId, outcome]`, `[deletedAt]` | `Cascade` from `User` & `JobApplication` |
| 15 | `CareerGoal` (`career_goals`) | N:1 `User` | Idx `[userId, status]`, `[userId, targetDate]`, `[deletedAt]` | `Cascade` from `User` |
| 16 | `CareerMilestone` (`career_milestones`) | N:1 `CareerGoal` | Idx `[goalId, displayOrder]`, `[goalId, isCompleted]` | `Cascade` from `CareerGoal` |
| 17 | `SavedJob` (`saved_jobs`) | N:1 `User` | Unique `[userId, jobUrl]` (`NULL`s distinct in PostgreSQL); idx `[userId, createdAt]`, `[companyId]` | `Cascade` from `User`; `SetNull` from `Company` |
| 18 | `RefreshToken` (`refresh_tokens`) | N:1 `User` | Unique `tokenHash`; idx `[userId, familyId]`, `[userId, expiresAt]`, `[revokedAt]` | `Cascade` from `User` |
| 19 | `ActivityLog` (`activity_logs`) | N:1 `User` | Idx `[userId, createdAt]`, `[entityType, entityId]`, `[action]` | `Cascade` from `User` |

*Design note*: `JobApplication.companyName` and `SavedJob.companyName` are intentionally retained alongside nullable `companyId` so historical records stay intact when a user removes a saved `Company` (`onDelete: SetNull`) or logs a role without a full company entry.

## 3. Enums (11)

- `UserRole`: `USER`, `ADMIN`
- `CVStatus`: `DRAFT`, `PUBLISHED`, `ARCHIVED`
- `CVSectionType`: `SUMMARY`, `EXPERIENCE`, `EDUCATION`, `SKILLS`, `PROJECTS`, `CERTIFICATIONS`, `LANGUAGES`, `SOCIAL_LINKS`, `CUSTOM`
- `EmploymentType`: `FULL_TIME`, `PART_TIME`, `CONTRACT`, `FREELANCE`, `INTERNSHIP`, `TEMPORARY`, `OTHER`
- `SkillCategory`: `TECHNICAL`, `SOFT`, `TOOL`, `FRAMEWORK`, `DOMAIN`
- `SkillProficiency`: `BEGINNER`, `INTERMEDIATE`, `ADVANCED`, `EXPERT`
- `LanguageProficiency`: `A1`, `A2`, `B1`, `B2`, `C1`, `C2`, `NATIVE`
- `ApplicationStatus`: `WISHLIST`, `APPLIED`, `ASSESSMENT`, `INTERVIEW`, `OFFER`, `REJECTED`, `WITHDRAWN`
- `InterviewType`: `PHONE_SCREEN`, `TECHNICAL`, `SYSTEM_DESIGN`, `BEHAVIORAL`, `PANEL`, `FINAL`, `OTHER`
- `InterviewOutcome`: `PENDING`, `PASSED`, `FAILED`, `RESCHEDULED`, `CANCELLED`
- `GoalStatus`: `NOT_STARTED`, `IN_PROGRESS`, `COMPLETED`, `PAUSED`

## 4. Seed Data (`prisma/seed.ts`)

Seeds **only** the 6 canonical system `CVTemplate` records:
1. `modern-professional` — Modern Professional
2. `minimal-ats` — Minimal ATS
3. `executive` — Executive
4. `developer` — Developer
5. `creative` — Creative
6. `corporate` — Corporate

**Idempotency**: Uses `key` lookup; inserts missing templates, skips templates where `isCustomized = true`, and updates unmodified system templates safely. Zero user/admin accounts or credentials are seeded.

## 5. Migrations & Commands (Run inside `careerforge-crm/backend/`)

- Initial DDL file: `prisma/migrations/20261222000000_init_careerforge_database/migration.sql` (generated offline via `prisma migrate diff` from `schema.prisma`; not yet applied to a live DB).
- Lockfile: `prisma/migrations/migration_lock.toml` (`provider = "postgresql"`).

```bash
# Format, validate, generate client (no DB needed)
npx prisma format
npx prisma validate
npm run prisma:generate

# Once DATABASE_URL points to a live PostgreSQL 15+ instance:
npx prisma migrate deploy     # Apply prepared initial migration safely
npx prisma migrate status     # Confirm migration history
npx prisma db seed            # Seed the 6 system CV templates idempotently
```

## 6. Local & Production Database Safety Notes

- **Local setup**: Start PostgreSQL 15+, create a dedicated database and least-privilege user, copy `.env.example` → `.env`, and set `DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/DATABASE_NAME?schema=public"`.
- **Production**: Require TLS (`?sslmode=require`), automated daily backups, point-in-time recovery, and run `npx prisma migrate deploy` (never `prisma migrate reset` or `prisma db push`).
- **Backup before migrations**: Always take a logical snapshot (`pg_dump`) prior to schema changes in production.
