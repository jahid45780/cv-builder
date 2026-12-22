import type { GoalStatus } from "@prisma/client";
import { NotFoundError } from "../../errors";
import type { PaginationMeta } from "../../types/api";
import { buildPaginationMeta, parsePagination } from "../../utils/pagination";
import { toGoalDTO, toMilestoneDTO } from "./career.mapper";
import { CareerRepository } from "./career.repository";
import type {
  CareerGoalDTO,
  CareerMilestoneDTO,
  CareerProgressSummaryDTO,
  CreateGoalInput,
  CreateMilestoneInput,
  ListGoalsQuery,
  UpdateGoalInput,
  UpdateMilestoneInput,
} from "./career.types";

const INITIAL_GOAL_STATUS_COUNTS: Record<GoalStatus, number> = {
  NOT_STARTED: 0,
  IN_PROGRESS: 0,
  COMPLETED: 0,
  PAUSED: 0,
};

export class CareerService {
  constructor(private readonly repository: CareerRepository = new CareerRepository()) {}

  async listGoals(
    userId: string,
    query: ListGoalsQuery
  ): Promise<{ items: CareerGoalDTO[]; meta: PaginationMeta }> {
    const { page, limit, skip } = parsePagination(query.page, query.limit);
    const { items, total } = await this.repository.findGoals(userId, query, skip, limit);
    return {
      items: items.map(toGoalDTO),
      meta: buildPaginationMeta(total, page, limit),
    };
  }

  async getGoal(userId: string, id: string): Promise<CareerGoalDTO> {
    const goal = await this.repository.findGoalByIdForUser(id, userId);
    if (!goal) {
      throw new NotFoundError("Career goal");
    }
    return toGoalDTO(goal);
  }

  async createGoal(userId: string, input: CreateGoalInput): Promise<CareerGoalDTO> {
    const status = input.status ?? "NOT_STARTED";
    const progressPercent =
      input.progressPercent !== undefined
        ? input.progressPercent
        : status === "COMPLETED"
          ? 100
          : 0;
    const completedAt = status === "COMPLETED" ? new Date() : null;

    const created = await this.repository.createGoal(userId, {
      ...input,
      status,
      progressPercent,
      completedAt,
    });
    return toGoalDTO(created);
  }

  async updateGoal(userId: string, id: string, input: UpdateGoalInput): Promise<CareerGoalDTO> {
    const existing = await this.repository.findGoalByIdForUser(id, userId);
    if (!existing) {
      throw new NotFoundError("Career goal");
    }

    let completedAt: Date | null | undefined = undefined;
    if (input.status === "COMPLETED" && existing.completedAt === null) {
      completedAt = new Date();
    } else if (input.status && input.status !== "COMPLETED" && existing.completedAt !== null) {
      completedAt = null;
    }

    const updated = await this.repository.updateGoal(id, {
      ...input,
      ...(completedAt !== undefined ? { completedAt } : {}),
    });
    return toGoalDTO(updated);
  }

  async deleteGoal(userId: string, id: string): Promise<void> {
    const existing = await this.repository.findGoalByIdForUser(id, userId);
    if (!existing) {
      throw new NotFoundError("Career goal");
    }
    await this.repository.softDeleteGoal(id);
  }

  async listMilestones(userId: string, goalId: string): Promise<CareerMilestoneDTO[]> {
    const milestones = await this.repository.findMilestonesByGoalForUser(goalId, userId);
    if (!milestones) {
      throw new NotFoundError("Career goal");
    }
    return milestones.map(toMilestoneDTO);
  }

  async createMilestone(userId: string, input: CreateMilestoneInput): Promise<CareerMilestoneDTO> {
    const goal = await this.repository.findGoalByIdForUser(input.goalId, userId);
    if (!goal) {
      throw new NotFoundError("Career goal");
    }

    const created = await this.repository.createMilestone(input);
    return toMilestoneDTO(created);
  }

  async updateMilestone(
    userId: string,
    id: string,
    input: UpdateMilestoneInput
  ): Promise<CareerMilestoneDTO> {
    const existing = await this.repository.findMilestoneByIdForUser(id, userId);
    if (!existing) {
      throw new NotFoundError("Career milestone");
    }

    let completedAt: Date | null | undefined = undefined;
    if (input.isCompleted === true && !existing.isCompleted) {
      completedAt = new Date();
    } else if (input.isCompleted === false && existing.isCompleted) {
      completedAt = null;
    }

    const updated = await this.repository.updateMilestone(id, existing.goalId, {
      ...input,
      ...(completedAt !== undefined ? { completedAt } : {}),
    });
    return toMilestoneDTO(updated);
  }

  async deleteMilestone(userId: string, id: string): Promise<void> {
    const existing = await this.repository.findMilestoneByIdForUser(id, userId);
    if (!existing) {
      throw new NotFoundError("Career milestone");
    }
    await this.repository.deleteMilestone(id, existing.goalId);
  }

  async getProgressSummary(userId: string): Promise<CareerProgressSummaryDTO> {
    const stats = await this.repository.getProgressStats(userId);
    const goalsByStatus: Record<GoalStatus, number> = { ...INITIAL_GOAL_STATUS_COUNTS };
    for (const row of stats.goalsByStatus) {
      goalsByStatus[row.status] = row._count._all;
    }

    return {
      totalGoals: stats.totalGoals,
      goalsByStatus,
      averageProgressPercent: stats.averageProgress,
      totalMilestones: stats.totalMilestones,
      completedMilestones: stats.completedMilestones,
    };
  }
}
