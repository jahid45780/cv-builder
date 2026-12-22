import request from "supertest";
import { describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app";
import { BadRequestError, ConflictError, NotFoundError } from "../src/errors";
import type { SavedJobRepository } from "../src/modules/saved-job/saved-job.repository";
import { SavedJobService } from "../src/modules/saved-job/saved-job.service";
import { createSavedJobSchema } from "../src/modules/saved-job/saved-job.validation";

const USER_ID = "11111111-1111-4111-8111-111111111111";
const JOB_ID = "22222222-2222-4222-8222-222222222222";
const COMPANY_ID = "33333333-3333-4333-8333-333333333333";

function makeSavedJobRecord(overrides: Record<string, unknown> = {}) {
  const now = new Date("2026-12-22T00:00:00.000Z");
  return {
    id: JOB_ID,
    userId: USER_ID,
    companyId: COMPANY_ID,
    companyName: "Northstar Labs",
    jobTitle: "Senior Backend Engineer",
    jobUrl: "https://northstar.example/careers/backend",
    location: "Remote",
    employmentType: "FULL_TIME",
    salaryMin: 140000,
    salaryMax: 180000,
    salaryCurrency: "USD",
    source: "LinkedIn",
    notes: "Strong TypeScript match",
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

function createMockRepository(overrides: Partial<SavedJobRepository> = {}): SavedJobRepository {
  return {
    findMany: vi.fn(),
    findByIdForUser: vi.fn(),
    findByUrlForUser: vi.fn(),
    findOwnedCompanyId: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    ...overrides,
  } as unknown as SavedJobRepository;
}

describe("SavedJobService", () => {
  it("creates a saved job and strips internal userId from DTO", async () => {
    const createFn = vi.fn().mockResolvedValue(makeSavedJobRecord());
    const repo = createMockRepository({
      findOwnedCompanyId: vi.fn().mockResolvedValue(COMPANY_ID),
      findByUrlForUser: vi.fn().mockResolvedValue(null),
      create: createFn,
    });
    const service = new SavedJobService(repo);

    const dto = await service.createSavedJob(USER_ID, {
      companyId: COMPANY_ID,
      companyName: "Northstar Labs",
      jobTitle: "Senior Backend Engineer",
      jobUrl: "https://northstar.example/careers/backend",
    });

    expect(dto.id).toBe(JOB_ID);
    expect("userId" in dto).toBe(false);
    expect(createFn).toHaveBeenCalledTimes(1);
  });

  it("lists saved jobs with pagination metadata", async () => {
    const repo = createMockRepository({
      findMany: vi.fn().mockResolvedValue({
        items: [makeSavedJobRecord()],
        total: 25,
      }),
    });
    const service = new SavedJobService(repo);

    const result = await service.listSavedJobs(USER_ID, { page: 2, limit: 10 });
    expect(result.items).toHaveLength(1);
    expect(result.meta).toEqual({
      page: 2,
      limit: 10,
      total: 25,
      totalPages: 3,
      hasNextPage: true,
      hasPreviousPage: true,
    });
  });

  it("returns saved job details when owned and throws NotFoundError otherwise", async () => {
    const repo = createMockRepository({
      findByIdForUser: vi
        .fn()
        .mockResolvedValueOnce(makeSavedJobRecord())
        .mockResolvedValueOnce(null),
    });
    const service = new SavedJobService(repo);

    const found = await service.getSavedJob(USER_ID, JOB_ID);
    expect(found.companyName).toBe("Northstar Labs");
    await expect(service.getSavedJob(USER_ID, JOB_ID)).rejects.toBeInstanceOf(NotFoundError);
  });

  it("rejects duplicate saved job URLs for the same user", async () => {
    const repo = createMockRepository({
      findByUrlForUser: vi.fn().mockResolvedValue(makeSavedJobRecord()),
    });
    const service = new SavedJobService(repo);

    await expect(
      service.createSavedJob(USER_ID, {
        companyName: "Northstar Labs",
        jobTitle: "Senior Backend Engineer",
        jobUrl: "https://northstar.example/careers/backend",
      })
    ).rejects.toBeInstanceOf(ConflictError);
  });

  it("rejects linking a saved job to an unowned company", async () => {
    const repo = createMockRepository({
      findOwnedCompanyId: vi.fn().mockResolvedValue(null),
    });
    const service = new SavedJobService(repo);

    await expect(
      service.createSavedJob(USER_ID, {
        companyId: COMPANY_ID,
        companyName: "Foreign Co",
        jobTitle: "Engineer",
      })
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  it("updates a saved job and rejects invalid salary range on partial update", async () => {
    const repo = createMockRepository({
      findByIdForUser: vi.fn().mockResolvedValue(makeSavedJobRecord({ salaryMin: 120000, salaryMax: 150000 })),
      update: vi.fn().mockResolvedValue(makeSavedJobRecord({ notes: "Updated" })),
    });
    const service = new SavedJobService(repo);

    await expect(
      service.updateSavedJob(USER_ID, JOB_ID, { salaryMin: 170000 })
    ).rejects.toBeInstanceOf(BadRequestError);

    const updated = await service.updateSavedJob(USER_ID, JOB_ID, { notes: "Updated" });
    expect(updated.notes).toBe("Updated");
  });

  it("deletes an owned saved job and throws NotFoundError for foreign/missing job", async () => {
    const deleteFn = vi.fn().mockResolvedValue(undefined);
    const repo = createMockRepository({
      findByIdForUser: vi
        .fn()
        .mockResolvedValueOnce(makeSavedJobRecord())
        .mockResolvedValueOnce(null),
      delete: deleteFn,
    });
    const service = new SavedJobService(repo);

    await service.deleteSavedJob(USER_ID, JOB_ID);
    expect(deleteFn).toHaveBeenCalledWith(JOB_ID);
    await expect(service.deleteSavedJob(USER_ID, JOB_ID)).rejects.toBeInstanceOf(NotFoundError);
  });

  it("validates URL scheme and salary bounds in Zod schema", () => {
    expect(
      createSavedJobSchema.safeParse({
        companyName: "Acme",
        jobTitle: "Dev",
        jobUrl: "javascript:alert(1)",
      }).success
    ).toBe(false);

    expect(
      createSavedJobSchema.safeParse({
        companyName: "Acme",
        jobTitle: "Dev",
        salaryMin: 200000,
        salaryMax: 100000,
      }).success
    ).toBe(false);
  });
});

describe("Saved Jobs HTTP boundary & validation", () => {
  const unauthApp = createApp();
  const authTestApp = createApp({
    authContextMiddleware: (req, _res, next) => {
      req.authUser = { id: USER_ID, role: "USER" };
      next();
    },
  });

  it("rejects unauthenticated requests with 401 even when x-user-id is spoofed", async () => {
    const res = await request(unauthApp).get("/api/v1/saved-jobs").set("x-user-id", USER_ID);
    expect(res.status).toBe(401);
  });

  it("returns 400 on invalid UUID param", async () => {
    const res = await request(authTestApp).get("/api/v1/saved-jobs/not-a-uuid");
    expect(res.status).toBe(400);
  });

  it("returns 400 on invalid create body and empty PATCH payload", async () => {
    const createRes = await request(authTestApp)
      .post("/api/v1/saved-jobs")
      .send({ companyName: "", jobTitle: "" });
    expect(createRes.status).toBe(400);

    const patchRes = await request(authTestApp)
      .patch(`/api/v1/saved-jobs/${JOB_ID}`)
      .send({});
    expect(patchRes.status).toBe(400);
  });
});
