import { describe, expect, it } from "vitest";
import {
  toApplicationAnalyticsDTO,
  toCareerAnalyticsDTO,
  toCVAnalyticsDTO,
  toInterviewAnalyticsDTO,
} from "../src/modules/analytics/analytics.mapper";
import { computeGoalProgress } from "../src/modules/career/career.repository";

describe("computeGoalProgress", () => {
  it("handles zero milestones by resetting progress to 0", () => {
    expect(computeGoalProgress(0, 0, "COMPLETED", new Date())).toEqual({
      progressPercent: 0,
      status: "NOT_STARTED",
      completedAt: null,
    });
  });

  it("marks goal IN_PROGRESS for partial completion and preserves PAUSED", () => {
    expect(computeGoalProgress(4, 1, "NOT_STARTED", null)).toEqual({
      progressPercent: 25,
      status: "IN_PROGRESS",
      completedAt: null,
    });
    expect(computeGoalProgress(4, 2, "PAUSED", null)).toEqual({
      progressPercent: 50,
      status: "PAUSED",
      completedAt: null,
    });
  });

  it("marks goal COMPLETED at 100% and sets completedAt", () => {
    const result = computeGoalProgress(3, 3, "IN_PROGRESS", null);
    expect(result.progressPercent).toBe(100);
    expect(result.status).toBe("COMPLETED");
    expect(result.completedAt).toBeInstanceOf(Date);
  });
});

describe("analytics mappers", () => {
  it("builds full CV status distribution with zero-filled missing buckets", () => {
    const dto = toCVAnalyticsDTO({
      total: 3,
      statusRows: [{ status: "PUBLISHED", _count: { _all: 2 } }],
      defaultCvId: "cv-1",
    });
    expect(dto.byStatus).toEqual({ DRAFT: 0, PUBLISHED: 2, ARCHIVED: 0 });
    expect(dto.defaultCvId).toBe("cv-1");
  });

  it("computes application response rate and preserves pipeline order", () => {
    const dto = toApplicationAnalyticsDTO({
      total: 5,
      appliedLast30Days: 4,
      statusRows: [
        { status: "WISHLIST", _count: { _all: 1 } },
        { status: "APPLIED", _count: { _all: 2 } },
        { status: "INTERVIEW", _count: { _all: 1 } },
        { status: "OFFER", _count: { _all: 1 } },
      ],
    });
    expect(dto.pipeline.map((item) => item.status)).toEqual([
      "WISHLIST",
      "APPLIED",
      "ASSESSMENT",
      "INTERVIEW",
      "OFFER",
      "REJECTED",
      "WITHDRAWN",
    ]);
    expect(dto.responseRatePercent).toBe(50);
  });

  it("computes zero response rate safely when no submitted applications exist", () => {
    const dto = toApplicationAnalyticsDTO({
      total: 2,
      appliedLast30Days: 0,
      statusRows: [{ status: "WISHLIST", _count: { _all: 2 } }],
    });
    expect(dto.responseRatePercent).toBe(0);
  });

  it("zero-fills interview outcome and type maps", () => {
    const dto = toInterviewAnalyticsDTO({
      total: 1,
      upcoming: 1,
      past: 0,
      outcomeRows: [{ outcome: "PENDING", _count: { _all: 1 } }],
      typeRows: [{ type: "TECHNICAL", _count: { _all: 1 } }],
    });
    expect(dto.byOutcome.PENDING).toBe(1);
    expect(dto.byOutcome.PASSED).toBe(0);
    expect(dto.byType.TECHNICAL).toBe(1);
    expect(dto.byType.FINAL).toBe(0);
  });

  it("computes career milestone completion percentage safely", () => {
    const dto = toCareerAnalyticsDTO({
      totalGoals: 2,
      statusRows: [{ status: "IN_PROGRESS", _count: { _all: 2 } }],
      averageProgressPercent: 50,
      totalMilestones: 8,
      completedMilestones: 3,
    });
    expect(dto.milestoneCompletionPercent).toBe(38);
    expect(dto.byStatus.COMPLETED).toBe(0);
  });
});
