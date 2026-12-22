import { describe, expect, it, vi } from "vitest";
import { ConflictError, NotFoundError } from "../src/errors";
import type { CompanyRepository } from "../src/modules/company/company.repository";
import { CompanyService } from "../src/modules/company/company.service";
import type { InterviewRepository } from "../src/modules/interview/interview.repository";
import { InterviewService } from "../src/modules/interview/interview.service";
import { toUserAccountDTO } from "../src/modules/user/user.mapper";

const USER_ID = "11111111-1111-4111-8111-111111111111";
const COMPANY_ID = "22222222-2222-4222-8222-222222222222";
const APP_ID = "33333333-3333-4333-8333-333333333333";
const INTERVIEW_ID = "44444444-4444-4444-8444-444444444444";

describe("CompanyService regression", () => {
  it("rejects duplicate company names per user and enforces ownership on delete", async () => {
    const repo = {
      findByNameForUser: vi.fn().mockResolvedValue({ id: COMPANY_ID, name: "Acme" }),
      findByIdForUser: vi.fn().mockResolvedValue(null),
      softDelete: vi.fn(),
    } as unknown as CompanyRepository;

    const service = new CompanyService(repo);
    await expect(service.createCompany(USER_ID, { name: "Acme" })).rejects.toBeInstanceOf(
      ConflictError
    );
    await expect(service.deleteCompany(USER_ID, COMPANY_ID)).rejects.toBeInstanceOf(NotFoundError);
  });
});

describe("InterviewService regression", () => {
  it("rejects scheduling an interview for a foreign or deleted application", async () => {
    const repo = {
      findOwnedJobApplicationId: vi.fn().mockResolvedValue(null),
      findByIdForUser: vi.fn().mockResolvedValue(null),
    } as unknown as InterviewRepository;

    const service = new InterviewService(repo);
    await expect(
      service.createInterview(USER_ID, {
        jobApplicationId: APP_ID,
        roundTitle: "Technical Screen",
        scheduledAt: new Date("2026-12-30T10:00:00.000Z"),
      })
    ).rejects.toBeInstanceOf(NotFoundError);

    await expect(service.getInterview(USER_ID, INTERVIEW_ID)).rejects.toBeInstanceOf(NotFoundError);
  });
});

describe("User mapper security regression", () => {
  it("strips passwordHash, tokenVersion, and deletedAt from UserAccountDTO", () => {
    const now = new Date("2026-12-22T00:00:00.000Z");
    const dto = toUserAccountDTO({
      id: USER_ID,
      name: "Test User",
      email: "user@example.com",
      passwordHash: "$2b$12$never-expose-this",
      role: "USER",
      isActive: true,
      emailVerifiedAt: null,
      tokenVersion: 3,
      deletedAt: null,
      createdAt: now,
      updatedAt: now,
    });

    expect("passwordHash" in dto).toBe(false);
    expect("tokenVersion" in dto).toBe(false);
    expect("deletedAt" in dto).toBe(false);
    expect(dto.email).toBe("user@example.com");
  });
});
