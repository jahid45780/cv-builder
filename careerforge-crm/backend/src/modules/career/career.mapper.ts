import type { CareerGoal, CareerMilestone } from "@prisma/client";
import type { CareerGoalDTO, CareerMilestoneDTO } from "./career.types";

export function toMilestoneDTO(milestone: CareerMilestone): CareerMilestoneDTO {
  return {
    id: milestone.id,
    goalId: milestone.goalId,
    title: milestone.title,
    description: milestone.description,
    dueDate: milestone.dueDate,
    isCompleted: milestone.isCompleted,
    completedAt: milestone.completedAt,
    displayOrder: milestone.displayOrder,
    createdAt: milestone.createdAt,
    updatedAt: milestone.updatedAt,
  };
}

export function toGoalDTO(goal: CareerGoal & { milestones?: CareerMilestone[] }): CareerGoalDTO {
  return {
    id: goal.id,
    title: goal.title,
    description: goal.description,
    category: goal.category,
    status: goal.status,
    progressPercent: goal.progressPercent,
    targetDate: goal.targetDate,
    completedAt: goal.completedAt,
    ...(goal.milestones ? { milestones: goal.milestones.map(toMilestoneDTO) } : {}),
    createdAt: goal.createdAt,
    updatedAt: goal.updatedAt,
  };
}
