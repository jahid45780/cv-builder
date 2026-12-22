import type { GoalStatus } from "@prisma/client";

export interface CareerMilestoneDTO {
  id: string;
  goalId: string;
  title: string;
  description: string | null;
  dueDate: Date | null;
  isCompleted: boolean;
  completedAt: Date | null;
  displayOrder: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface CareerGoalDTO {
  id: string;
  title: string;
  description: string | null;
  category: string | null;
  status: GoalStatus;
  progressPercent: number;
  targetDate: Date | null;
  completedAt: Date | null;
  milestones?: CareerMilestoneDTO[];
  createdAt: Date;
  updatedAt: Date;
}

export interface CareerProgressSummaryDTO {
  totalGoals: number;
  goalsByStatus: Record<GoalStatus, number>;
  averageProgressPercent: number;
  totalMilestones: number;
  completedMilestones: number;
}

export interface ListGoalsQuery {
  page?: number;
  limit?: number;
  status?: GoalStatus;
  category?: string;
}

export interface CreateGoalInput {
  title: string;
  description?: string | null;
  category?: string | null;
  status?: GoalStatus;
  progressPercent?: number;
  targetDate?: Date | null;
}

export type UpdateGoalInput = Partial<CreateGoalInput>;

export interface CreateMilestoneInput {
  goalId: string;
  title: string;
  description?: string | null;
  dueDate?: Date | null;
  isCompleted?: boolean;
  displayOrder?: number;
}

export type UpdateMilestoneInput = Partial<Omit<CreateMilestoneInput, "goalId">>;
