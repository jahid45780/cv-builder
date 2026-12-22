import type {
  ApplicationStatus,
  CVStatus,
  GoalStatus,
  InterviewOutcome,
  InterviewType,
} from "@prisma/client";
import { APPLICATION_PIPELINE_ORDER } from "../../constants/application-status";
import type {
  ApplicationAnalyticsDTO,
  CareerAnalyticsDTO,
  CVAnalyticsDTO,
  InterviewAnalyticsDTO,
} from "./analytics.types";

export function buildCountMap<K extends string>(
  keys: readonly K[],
  rows: ReadonlyArray<{ key: K; count: number }>
): Record<K, number> {
  const result = {} as Record<K, number>;
  for (const key of keys) {
    result[key] = 0;
  }
  for (const row of rows) {
    result[row.key] = row.count;
  }
  return result;
}

export function toCVAnalyticsDTO(input: {
  total: number;
  statusRows: Array<{ status: CVStatus; _count: { _all: number } }>;
  defaultCvId: string | null;
}): CVAnalyticsDTO {
  const byStatus = buildCountMap<CVStatus>(
    ["DRAFT", "PUBLISHED", "ARCHIVED"],
    input.statusRows.map((row) => ({ key: row.status, count: row._count._all }))
  );
  return {
    total: input.total,
    byStatus,
    defaultCvId: input.defaultCvId,
  };
}

export function toApplicationAnalyticsDTO(input: {
  total: number;
  statusRows: Array<{ status: ApplicationStatus; _count: { _all: number } }>;
  appliedLast30Days: number;
}): ApplicationAnalyticsDTO {
  const byStatus = buildCountMap<ApplicationStatus>(
    APPLICATION_PIPELINE_ORDER,
    input.statusRows.map((row) => ({ key: row.status, count: row._count._all }))
  );

  const pipeline = APPLICATION_PIPELINE_ORDER.map((status) => ({
    status,
    count: byStatus[status],
  }));

  const submittedCount =
    byStatus.APPLIED +
    byStatus.ASSESSMENT +
    byStatus.INTERVIEW +
    byStatus.OFFER +
    byStatus.REJECTED;
  const respondedCount =
    byStatus.ASSESSMENT + byStatus.INTERVIEW + byStatus.OFFER + byStatus.REJECTED;
  const responseRatePercent =
    submittedCount > 0 ? Math.round((respondedCount / submittedCount) * 100) : 0;

  return {
    total: input.total,
    byStatus,
    pipeline,
    appliedLast30Days: input.appliedLast30Days,
    responseRatePercent,
  };
}

export function toInterviewAnalyticsDTO(input: {
  total: number;
  upcoming: number;
  past: number;
  outcomeRows: Array<{ outcome: InterviewOutcome; _count: { _all: number } }>;
  typeRows: Array<{ type: InterviewType; _count: { _all: number } }>;
}): InterviewAnalyticsDTO {
  return {
    total: input.total,
    upcoming: input.upcoming,
    past: input.past,
    byOutcome: buildCountMap<InterviewOutcome>(
      ["PENDING", "PASSED", "FAILED", "RESCHEDULED", "CANCELLED"],
      input.outcomeRows.map((row) => ({ key: row.outcome, count: row._count._all }))
    ),
    byType: buildCountMap<InterviewType>(
      ["PHONE_SCREEN", "TECHNICAL", "SYSTEM_DESIGN", "BEHAVIORAL", "PANEL", "FINAL", "OTHER"],
      input.typeRows.map((row) => ({ key: row.type, count: row._count._all }))
    ),
  };
}

export function toCareerAnalyticsDTO(input: {
  totalGoals: number;
  statusRows: Array<{ status: GoalStatus; _count: { _all: number } }>;
  averageProgressPercent: number;
  totalMilestones: number;
  completedMilestones: number;
}): CareerAnalyticsDTO {
  const milestoneCompletionPercent =
    input.totalMilestones > 0
      ? Math.round((input.completedMilestones / input.totalMilestones) * 100)
      : 0;

  return {
    totalGoals: input.totalGoals,
    byStatus: buildCountMap<GoalStatus>(
      ["NOT_STARTED", "IN_PROGRESS", "COMPLETED", "PAUSED"],
      input.statusRows.map((row) => ({ key: row.status, count: row._count._all }))
    ),
    averageProgressPercent: input.averageProgressPercent,
    totalMilestones: input.totalMilestones,
    completedMilestones: input.completedMilestones,
    milestoneCompletionPercent,
  };
}
