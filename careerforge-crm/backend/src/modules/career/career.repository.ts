import type { CareerGoal, CareerMilestone, GoalStatus, Prisma } from "@prisma/client";
import { prisma } from "../../config/database";
import type {
  CreateGoalInput,
  CreateMilestoneInput,
  ListGoalsQuery,
  UpdateGoalInput,
  UpdateMilestoneInput,
} from "./career.types";

export type GoalWithMilestones = CareerGoal & { milestones: CareerMilestone[] };

export interface MilestoneWithGoal extends CareerMilestone {
  goal: CareerGoal;
}

export interface PaginatedGoalsResult {
  items: GoalWithMilestones[];
  total: number;
}

export function computeGoalProgress(
  totalMilestones: number,
  completedMilestones: number,
  currentStatus: GoalStatus,
  existingCompletedAt: Date | null
): { progressPercent: number; status: GoalStatus; completedAt: Date | null } {
  if (totalMilestones <= 0) {
    return {
      progressPercent: 0,
      status: currentStatus === "COMPLETED" ? "NOT_STARTED" : currentStatus,
      completedAt: currentStatus === "COMPLETED" ? null : existingCompletedAt,
    };
  }

  const progressPercent = Math.round((completedMilestones / totalMilestones) * 100);
  if (completedMilestones === totalMilestones) {
    return {
      progressPercent: 100,
      status: "COMPLETED",
      completedAt: existingCompletedAt ?? new Date(),
    };
  }

  if (currentStatus === "PAUSED") {
    return { progressPercent, status: "PAUSED", completedAt: null };
  }

  return {
    progressPercent,
    status: completedMilestones > 0 ? "IN_PROGRESS" : "NOT_STARTED",
    completedAt: null,
  };
}

async function recalculateGoalProgressTx(
  tx: Prisma.TransactionClient,
  goalId: string
): Promise<void> {
  const goal = await tx.careerGoal.findUnique({ where: { id: goalId } });
  if (!goal || goal.deletedAt !== null) {
    return;
  }

  const [totalMilestones, completedMilestones] = await Promise.all([
    tx.careerMilestone.count({ where: { goalId } }),
    tx.careerMilestone.count({ where: { goalId, isCompleted: true } }),
  ]);

  const next = computeGoalProgress(
    totalMilestones,
    completedMilestones,
    goal.status,
    goal.completedAt
  );

  await tx.careerGoal.update({
    where: { id: goalId },
    data: {
      progressPercent: next.progressPercent,
      status: next.status,
      completedAt: next.completedAt,
    },
  });
}

export class CareerRepository {
  async findGoals(
    userId: string,
    query: ListGoalsQuery,
    skip: number,
    take: number
  ): Promise<PaginatedGoalsResult> {
    const where: Prisma.CareerGoalWhereInput = {
      userId,
      deletedAt: null,
      ...(query.status ? { status: query.status } : {}),
      ...(query.category ? { category: { equals: query.category, mode: "insensitive" } } : {}),
    };

    const [items, total] = await prisma.$transaction([
      prisma.careerGoal.findMany({
        where,
        include: {
          milestones: {
            orderBy: [{ displayOrder: "asc" }, { createdAt: "asc" }],
          },
        },
        orderBy: [{ targetDate: "asc" }, { createdAt: "desc" }],
        skip,
        take,
      }),
      prisma.careerGoal.count({ where }),
    ]);

    return { items, total };
  }

  async findGoalByIdForUser(id: string, userId: string): Promise<GoalWithMilestones | null> {
    return prisma.careerGoal.findFirst({
      where: { id, userId, deletedAt: null },
      include: {
        milestones: {
          orderBy: [{ displayOrder: "asc" }, { createdAt: "asc" }],
        },
      },
    });
  }

  async createGoal(
    userId: string,
    data: CreateGoalInput & { completedAt: Date | null }
  ): Promise<GoalWithMilestones> {
    return prisma.careerGoal.create({
      data: {
        userId,
        title: data.title,
        description: data.description ?? null,
        category: data.category ?? null,
        status: data.status ?? "NOT_STARTED",
        progressPercent: data.progressPercent ?? 0,
        targetDate: data.targetDate ?? null,
        completedAt: data.completedAt,
      },
      include: { milestones: true },
    });
  }

  async updateGoal(
    id: string,
    data: UpdateGoalInput & { completedAt?: Date | null }
  ): Promise<GoalWithMilestones> {
    return prisma.careerGoal.update({
      where: { id },
      data,
      include: {
        milestones: {
          orderBy: [{ displayOrder: "asc" }, { createdAt: "asc" }],
        },
      },
    });
  }

  async softDeleteGoal(id: string): Promise<void> {
    await prisma.careerGoal.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }

  async findMilestonesByGoalForUser(
    goalId: string,
    userId: string
  ): Promise<CareerMilestone[] | null> {
    const goal = await prisma.careerGoal.findFirst({
      where: { id: goalId, userId, deletedAt: null },
      select: { id: true },
    });
    if (!goal) {
      return null;
    }

    return prisma.careerMilestone.findMany({
      where: { goalId },
      orderBy: [{ displayOrder: "asc" }, { createdAt: "asc" }],
    });
  }

  async findMilestoneByIdForUser(id: string, userId: string): Promise<MilestoneWithGoal | null> {
    return prisma.careerMilestone.findFirst({
      where: {
        id,
        goal: { userId, deletedAt: null },
      },
      include: { goal: true },
    });
  }

  async createMilestone(data: CreateMilestoneInput): Promise<CareerMilestone> {
    return prisma.$transaction(async (tx) => {
      const isCompleted = data.isCompleted ?? false;
      const created = await tx.careerMilestone.create({
        data: {
          goalId: data.goalId,
          title: data.title,
          description: data.description ?? null,
          dueDate: data.dueDate ?? null,
          isCompleted,
          completedAt: isCompleted ? new Date() : null,
          displayOrder: data.displayOrder ?? 0,
        },
      });
      await recalculateGoalProgressTx(tx, data.goalId);
      return created;
    });
  }

  async updateMilestone(
    id: string,
    goalId: string,
    data: UpdateMilestoneInput & { completedAt?: Date | null }
  ): Promise<CareerMilestone> {
    return prisma.$transaction(async (tx) => {
      const updated = await tx.careerMilestone.update({
        where: { id },
        data,
      });
      await recalculateGoalProgressTx(tx, goalId);
      return updated;
    });
  }

  async deleteMilestone(id: string, goalId: string): Promise<void> {
    await prisma.$transaction(async (tx) => {
      await tx.careerMilestone.delete({ where: { id } });
      await recalculateGoalProgressTx(tx, goalId);
    });
  }

  async getProgressStats(userId: string): Promise<{
    goalsByStatus: Array<{ status: GoalStatus; _count: { _all: number } }>;
    averageProgress: number;
    totalGoals: number;
    totalMilestones: number;
    completedMilestones: number;
  }> {
    const goalWhere: Prisma.CareerGoalWhereInput = { userId, deletedAt: null };
    const [grouped, aggregate, totalMilestones, completedMilestones] = await Promise.all([
      prisma.careerGoal.groupBy({
        by: ["status"],
        where: goalWhere,
        _count: { _all: true },
      }),
      prisma.careerGoal.aggregate({
        where: goalWhere,
        _count: { _all: true },
        _avg: { progressPercent: true },
      }),
      prisma.careerMilestone.count({
        where: { goal: goalWhere },
      }),
      prisma.careerMilestone.count({
        where: { goal: goalWhere, isCompleted: true },
      }),
    ]);

    return {
      goalsByStatus: grouped,
      averageProgress: Math.round(aggregate._avg.progressPercent ?? 0),
      totalGoals: aggregate._count._all,
      totalMilestones,
      completedMilestones,
    };
  }
}
