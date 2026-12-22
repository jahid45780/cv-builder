import { z } from "zod";
import { isoDateSchema } from "../../utils/validation";

const baseEducationSchema = z.object({
  institution: z.string().trim().min(2).max(200),
  degree: z.string().trim().min(1).max(150),
  fieldOfStudy: z.string().trim().max(150).nullable().optional(),
  location: z.string().trim().max(150).nullable().optional(),
  startDate: isoDateSchema,
  endDate: isoDateSchema.nullable().optional(),
  isCurrent: z.boolean().optional(),
  gpa: z.string().trim().max(20).nullable().optional(),
  description: z.string().trim().max(4000).nullable().optional(),
  displayOrder: z.number().int().min(0).max(500).optional(),
});

export const createEducationSchema = baseEducationSchema.refine(
  (data) => !data.endDate || data.endDate >= data.startDate,
  { message: "endDate must be on or after startDate", path: ["endDate"] }
);

export const updateEducationSchema = baseEducationSchema
  .partial()
  .refine((data) => !data.startDate || !data.endDate || data.endDate >= data.startDate, {
    message: "endDate must be on or after startDate",
    path: ["endDate"],
  });
