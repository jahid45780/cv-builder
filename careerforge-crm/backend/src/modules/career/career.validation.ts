import { GoalStatus } from "@prisma/client";
import { z } from "zod";
import { isoDateSchema, paginationQuerySchema } from "../../utils/validation";

export const goalIdParamSchema = z.object({
  goalId: z.string().uuid("Goal ID must be a valid UUID"),
});

export const listGoalsQuerySchema = paginationQuerySchema.extend({
  status: z.nativeEnum(GoalStatus).optional(),
  category: z.string().trim().min(1).max(80).optional(),
});

export const createGoalSchema = z.object({
  title: z.string().trim().min(1, "Goal title is required").max(200),
  description: z.string().trim().max(5000).nullable().optional(),
  category: z.string().trim().min(1).max(80).nullable().optional(),
  status: z.nativeEnum(GoalStatus).optional(),
  progressPercent: z.number().int().min(0).max(100).optional(),
  targetDate: isoDateSchema.nullable().optional(),
});

export const updateGoalSchema = createGoalSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided to update the career goal",
  });

export const createMilestoneSchema = z.object({
  goalId: z.string().uuid("Goal ID must be a valid UUID"),
  title: z.string().trim().min(1, "Milestone title is required").max(200),
  description: z.string().trim().max(5000).nullable().optional(),
  dueDate: isoDateSchema.nullable().optional(),
  isCompleted: z.boolean().optional(),
  displayOrder: z.number().int().min(0).max(1000).optional(),
});

export const updateMilestoneSchema = createMilestoneSchema
  .omit({ goalId: true })
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided to update the milestone",
  });
