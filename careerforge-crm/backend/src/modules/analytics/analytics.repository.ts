import type {
  ApplicationStatus,
  CVStatus,
  GoalStatus,
  InterviewOutcome,
  InterviewType,
  Prisma,
} from "@prisma/client";
import { prisma } from "../../config/database";

export class AnalyticsRepository {
  async getOverviewStats(userId: string) {
    const now = new Date();
    const [
      totalCvs,
      publishedCvs,
      totalApplications,
      activeApplications,
      offerApplications,
      totalInterviews,
      upcomingInterviews,
      passedInterviews,
      goalAggregate,
      completedGoals,
      companiesCount,
      skillsCount,
    ] = await Promise.all([
      prisma.cV.count({ where: { userId, deletedAt: null } }),
      prisma.cV.count({ where: { userId, deletedAt: null, status: "PUBLISHED" } }),
      prisma.jobApplication.count({ where: { userId, deletedAt: null } }),
      prisma.jobApplication.count({
        where: {
          userId,
          deletedAt: null,
          status: { in: ["APPLIED", "ASSESSMENT", "INTERVIEW", "OFFER"] },
        },
      }),
      prisma.jobApplication.count({ where: { userId, deletedAt: null, status: "OFFER" } }),
      prisma.interview.count({ where: { userId, deletedAt: null } }),
      prisma.interview.count({
        where: { userId, deletedAt: null, scheduledAt: { gte: now }, outcome: "PENDING" },
      }),
      prisma.interview.count({ where: { userId, deletedAt: null, outcome: "PASSED" } }),
      prisma.careerGoal.aggregate({
        where: { userId, deletedAt: null },
        _count: { _all: true },
        _avg: { progressPercent: true },
      }),
      prisma.careerGoal.count({ where: { userId, deletedAt: null, status: "COMPLETED" } }),
      prisma.company.count({ where: { userId, deletedAt: null } }),
      prisma.skill.count({ where: { userId } }),
    ]);

    return {
      totalCvs,
      publishedCvs,
      totalApplications,
      activeApplications,
      offerApplications,
      totalInterviews,
      upcomingInterviews,
      passedInterviews,
      totalGoals: goalAggregate._count._all,
      completedGoals,
      averageGoalProgressPercent: Math.round(goalAggregate._avg.progressPercent ?? 0),
      companiesCount,
      skillsCount,
    };
  }

  async getCVStats(userId: string): Promise<{
    total: number;
    statusRows: Array<{ status: CVStatus; _count: { _all: number } }>;
    defaultCvId: string | null;
  }> {
    const where: Prisma.CVWhereInput = { userId, deletedAt: null };
    const [total, statusRows, defaultCv] = await Promise.all([
      prisma.cV.count({ where }),
      prisma.cV.groupBy({ by: ["status"], where, _count: { _all: true } }),
      prisma.cV.findFirst({ where: { ...where, isDefault: true }, select: { id: true } }),
    ]);

    return { total, statusRows, defaultCvId: defaultCv?.id ?? null };
  }

  async getApplicationStats(
    userId: string,
    lookbackDays = 30
  ): Promise<{
    total: number;
    statusRows: Array<{ status: ApplicationStatus; _count: { _all: number } }>;
    appliedLast30Days: number;
  }> {
    const where: Prisma.JobApplicationWhereInput = { userId, deletedAt: null };
    const since = new Date(Date.now() - lookbackDays * 24 * 60 * 60 * 1000);

    const [total, statusRows, appliedLast30Days] = await Promise.all([
      prisma.jobApplication.count({ where }),
      prisma.jobApplication.groupBy({ by: ["status"], where, _count: { _all: true } }),
      prisma.jobApplication.count({ where: { ...where, appliedAt: { gte: since } } }),
    ]);

    return { total, statusRows, appliedLast30Days };
  }

  async getInterviewStats(userId: string): Promise<{
    total: number;
    upcoming: number;
    past: number;
    outcomeRows: Array<{ outcome: InterviewOutcome; _count: { _all: number } }>;
    typeRows: Array<{ type: InterviewType; _count: { _all: number } }>;
  }> {
    const now = new Date();
    const where: Prisma.InterviewWhereInput = { userId, deletedAt: null };

    const [total, upcoming, past, outcomeRows, typeRows] = await Promise.all([
      prisma.interview.count({ where }),
      prisma.interview.count({ where: { ...where, scheduledAt: { gte: now } } }),
      prisma.interview.count({ where: { ...where, scheduledAt: { lt: now } } }),
      prisma.interview.groupBy({ by: ["outcome"], where, _count: { _all: true } }),
      prisma.interview.groupBy({ by: ["type"], where, _count: { _all: true } }),
    ]);

    return { total, upcoming, past, outcomeRows, typeRows };
  }

  async getCareerStats(userId: string): Promise<{
    totalGoals: number;
    statusRows: Array<{ status: GoalStatus; _count: { _all: number } }>;
    averageProgressPercent: number;
    totalMilestones: number;
    completedMilestones: number;
  }> {
    const goalWhere: Prisma.CareerGoalWhereInput = { userId, deletedAt: null };
    const [statusRows, aggregate, totalMilestones, completedMilestones] = await Promise.all([
      prisma.careerGoal.groupBy({ by: ["status"], where: goalWhere, _count: { _all: true } }),
      prisma.careerGoal.aggregate({
        where: goalWhere,
        _count: { _all: true },
        _avg: { progressPercent: true },
      }),
      prisma.careerMilestone.count({ where: { goal: goalWhere } }),
      prisma.careerMilestone.count({ where: { goal: goalWhere, isCompleted: true } }),
    ]);

    return {
      totalGoals: aggregate._count._all,
      statusRows,
      averageProgressPercent: Math.round(aggregate._avg.progressPercent ?? 0),
      totalMilestones,
      completedMilestones,
    };
  }
}
