import { describe, expect, it, vi } from "vitest";
import { BadRequestError, NotFoundError } from "../src/errors";
import type { JobApplicationRepository } from "../src/modules/job-application/job-application.repository";
import { JobApplicationService } from "../src/modules/job-application/job-application.service";
import { createJobApplicationSchema } from "../src/modules/job-application/job-application.validation";

const USER_ID = "11111111-1111-4111-8111-111111111111";
const APP_ID = "22222222-2222-4222-8222-222222222222";
const COMPANY_ID = "33333333-3333-4333-8333-333333333333";
const CV_ID = "44444444-4444-4444-8444-444444444444";

function makeApplication(overrides: Record<string, unknown> = {}) {
  const now = new Date("2026-12-01T00:00:00.000Z");
  return {
    id: APP_ID,
    userId: USER_ID,
    companyId: COMPANY_ID,
    cvId: CV_ID,
    companyName: "Acme Corp",
    jobTitle: "Staff Engineer",
    jobDescription: null,
    jobUrl: "https://acme.example/jobs/1",
    location: "Remote",
    employmentType: "FULL_TIME",
    salaryMin: 150000,
    salaryMax: 180000,
    salaryCurrency: "USD",
    status: "WISHLIST",
    positionOrder: 0,
    appliedAt: null,
    notes: null,
    deletedAt: null,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

function createMockRepository(
  overrides: Partial<JobApplicationRepository> = {}
): JobApplicationRepository {
  return {
    findMany: vi.fn(),
    findByIdForUser: vi.fn(),
    findOwnedCompanyId: vi.fn(),
    findOwnedCvId: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    updateStatus: vi.fn(),
    softDelete: vi.fn(),
    ...overrides,
  } as unknown as JobApplicationRepository;
}

describe("JobApplication validation & service", () => {
  it("rejects salaryMin greater than salaryMax at validation time", () => {
    const parsed = createJobApplicationSchema.safeParse({
      companyName: "Acme",
      jobTitle: "Engineer",
      salaryMin: 200000,
      salaryMax: 150000,
    });
    expect(parsed.success).toBe(false);
  });

  it("rejects creating an application linked to a foreign company or CV", async () => {
    const repo = createMockRepository({
      findOwnedCompanyId: vi.fn().mockResolvedValue(null),
    });
    const service = new JobApplicationService(repo);

    await expect(
      service.createApplication(USER_ID, {
        companyId: COMPANY_ID,
        companyName: "Other Co",
        jobTitle: "Engineer",
      })
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  it("sets appliedAt automatically when transitioning from WISHLIST to APPLIED", async () => {
    const updateStatus = vi.fn().mockImplementation(async (_id, data) =>
      makeApplication({ status: data.status, appliedAt: data.appliedAt ?? null })
    );
    const repo = createMockRepository({
      findByIdForUser: vi.fn().mockResolvedValue(makeApplication({ appliedAt: null })),
      updateStatus,
    });
    const service = new JobApplicationService(repo);

    const updated = await service.updateApplicationStatus(USER_ID, APP_ID, {
      status: "APPLIED",
      positionOrder: 2,
    });
    expect(updated.status).toBe("APPLIED");
    expect(updated.appliedAt).toBeInstanceOf(Date);
  });

  it("preserves existing appliedAt when already set", async () => {
    const originalDate = new Date("2026-11-15T12:00:00.000Z");
    const updateStatus = vi.fn().mockImplementation(async (_id, data) =>
      makeApplication({ status: data.status, appliedAt: data.appliedAt ?? originalDate })
    );
    const repo = createMockRepository({
      findByIdForUser: vi.fn().mockResolvedValue(makeApplication({ appliedAt: originalDate })),
      updateStatus,
    });
    const service = new JobApplicationService(repo);

    await service.updateApplicationStatus(USER_ID, APP_ID, { status: "APPLIED" });
    expect(updateStatus).toHaveBeenCalledWith(APP_ID, {
      status: "APPLIED",
      positionOrder: undefined,
    });
  });

  it("rejects partial update when resulting salaryMin exceeds existing salaryMax", async () => {
    const repo = createMockRepository({
      findByIdForUser: vi
        .fn()
        .mockResolvedValue(makeApplication({ salaryMin: 100000, salaryMax: 150000 })),
    });
    const service = new JobApplicationService(repo);

    await expect(
      service.updateApplication(USER_ID, APP_ID, { salaryMin: 175000 })
    ).rejects.toBeInstanceOf(BadRequestError);
  });
});
