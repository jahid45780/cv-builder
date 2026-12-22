import { describe, expect, it, vi } from "vitest";
import { BadRequestError, ConflictError, NotFoundError } from "../src/errors";
import type { CVRepository } from "../src/modules/cv/cv.repository";
import { CVService } from "../src/modules/cv/cv.service";

const USER_ID = "11111111-1111-4111-8111-111111111111";
const CV_ID = "22222222-2222-4222-8222-222222222222";
const TEMPLATE_ID = "33333333-3333-4333-8333-333333333333";
const SEC_1 = "44444444-4444-4444-8444-444444444444";
const SEC_2 = "55555555-5555-4555-8555-555555555555";

function makeCVRecord(overrides: Record<string, unknown> = {}) {
  const now = new Date("2026-12-01T00:00:00.000Z");
  return {
    id: CV_ID,
    userId: USER_ID,
    templateId: TEMPLATE_ID,
    title: "Backend Engineer CV",
    slug: "backend-engineer-cv",
    summary: "Experienced engineer",
    themeSettings: null,
    isDefault: false,
    status: "DRAFT",
    version: 1,
    deletedAt: null,
    createdAt: now,
    updatedAt: now,
    sections: [],
    ...overrides,
  };
}

function createMockRepository(overrides: Partial<CVRepository> = {}): CVRepository {
  return {
    findMany: vi.fn(),
    findByIdForUser: vi.fn(),
    findActiveTemplate: vi.fn(),
    findBySlugForUser: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    softDelete: vi.fn(),
    duplicate: vi.fn(),
    findSection: vi.fn(),
    createSection: vi.fn(),
    updateSection: vi.fn(),
    deleteSection: vi.fn(),
    countMatchingSections: vi.fn(),
    reorderSections: vi.fn(),
    ...overrides,
  } as unknown as CVRepository;
}

describe("CVService", () => {
  it("throws NotFoundError when accessing a CV not owned by the user", async () => {
    const repo = createMockRepository({
      findByIdForUser: vi.fn().mockResolvedValue(null),
    });
    const service = new CVService(repo);

    await expect(service.getCVById(USER_ID, CV_ID)).rejects.toBeInstanceOf(NotFoundError);
  });

  it("rejects CV creation with an inactive or unknown template", async () => {
    const repo = createMockRepository({
      findActiveTemplate: vi.fn().mockResolvedValue(null),
    });
    const service = new CVService(repo);

    await expect(
      service.createCV(USER_ID, { title: "My CV", templateId: TEMPLATE_ID })
    ).rejects.toBeInstanceOf(BadRequestError);
  });

  it("throws ConflictError when an explicit slug already exists for the user", async () => {
    const repo = createMockRepository({
      findActiveTemplate: vi.fn().mockResolvedValue({ id: TEMPLATE_ID }),
      findBySlugForUser: vi.fn().mockResolvedValue(makeCVRecord()),
    });
    const service = new CVService(repo);

    await expect(
      service.createCV(USER_ID, {
        title: "My CV",
        slug: "backend-engineer-cv",
        templateId: TEMPLATE_ID,
      })
    ).rejects.toBeInstanceOf(ConflictError);
  });

  it("duplicates a CV with a new slug and (Copy) suffix", async () => {
    const source = makeCVRecord({ sections: [] });
    const duplicateFn = vi.fn().mockImplementation(async (_src, newSlug: string, newTitle: string) =>
      makeCVRecord({ id: "99999999-9999-4999-8999-999999999999", slug: newSlug, title: newTitle })
    );
    const repo = createMockRepository({
      findByIdForUser: vi.fn().mockResolvedValue(source),
      duplicate: duplicateFn,
    });
    const service = new CVService(repo);

    const result = await service.duplicateCV(USER_ID, CV_ID);
    expect(result.title).toBe("Backend Engineer CV (Copy)");
    expect(result.slug).toMatch(/^backend-engineer-cv-[a-f0-9]{6}$/);
    expect(duplicateFn).toHaveBeenCalledTimes(1);
  });

  it("rejects duplicate or foreign section IDs during reorder", async () => {
    const repo = createMockRepository({
      findByIdForUser: vi.fn().mockResolvedValue(makeCVRecord()),
      countMatchingSections: vi.fn().mockResolvedValue(1),
    });
    const service = new CVService(repo);

    await expect(
      service.reorderSections(USER_ID, CV_ID, {
        items: [
          { id: SEC_1, displayOrder: 0 },
          { id: SEC_1, displayOrder: 1 },
        ],
      })
    ).rejects.toBeInstanceOf(BadRequestError);

    await expect(
      service.reorderSections(USER_ID, CV_ID, {
        items: [
          { id: SEC_1, displayOrder: 0 },
          { id: SEC_2, displayOrder: 1 },
        ],
      })
    ).rejects.toBeInstanceOf(BadRequestError);
  });
});
