import { InterviewOutcome, InterviewType } from "@prisma/client";
import { z } from "zod";
import { isoDateSchema, paginationQuerySchema, safeHttpUrlSchema } from "../../utils/validation";

export const prepChecklistItemSchema = z.object({
  label: z.string().trim().min(1, "Checklist item label is required").max(200),
  completed: z.boolean(),
});

export const listInterviewsQuerySchema = paginationQuerySchema.extend({
  jobApplicationId: z.string().uuid("Job application ID must be a valid UUID").optional(),
  outcome: z.nativeEnum(InterviewOutcome).optional(),
  type: z.nativeEnum(InterviewType).optional(),
  upcoming: z
    .enum(["true", "false"])
    .transform((value) => value === "true")
    .optional(),
});

export const createInterviewSchema = z.object({
  jobApplicationId: z.string().uuid("Job application ID must be a valid UUID"),
  roundTitle: z.string().trim().min(1, "Round title is required").max(150),
  type: z.nativeEnum(InterviewType).optional(),
  scheduledAt: isoDateSchema,
  durationMinutes: z.number().int().min(5).max(480).nullable().optional(),
  meetingUrl: safeHttpUrlSchema.nullable().optional(),
  location: z.string().trim().min(1).max(250).nullable().optional(),
  interviewerNames: z.array(z.string().trim().min(1).max(120)).max(20).optional(),
  notes: z.string().trim().max(10000).nullable().optional(),
  prepChecklist: z.array(prepChecklistItemSchema).max(100).nullable().optional(),
  outcome: z.nativeEnum(InterviewOutcome).optional(),
});

export const updateInterviewSchema = createInterviewSchema
  .omit({ jobApplicationId: true })
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided to update the interview",
  });
