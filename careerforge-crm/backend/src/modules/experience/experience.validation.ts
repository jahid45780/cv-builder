import { EmploymentType } from "@prisma/client";
import { z } from "zod";
import { isoDateSchema } from "../../utils/validation";

const baseExperienceSchema = z.object({
  companyName: z.string().trim().min(1).max(180),
  jobTitle: z.string().trim().min(1).max(180),
  location: z.string().trim().max(150).nullable().optional(),
  employmentType: z.nativeEnum(EmploymentType).nullable().optional(),
  startDate: isoDateSchema,
  endDate: isoDateSchema.nullable().optional(),
  isCurrent: z.boolean().optional(),
  summary: z.string().trim().max(5000).nullable().optional(),
  highlights: z.array(z.string().trim().min(1).max(500)).max(30).optional(),
  displayOrder: z.number().int().min(0).max(500).optional(),
});

export const createExperienceSchema = baseExperienceSchema.refine(
  (data) => !data.endDate || data.endDate >= data.startDate,
  { message: "endDate must be on or after startDate", path: ["endDate"] }
);

export const updateExperienceSchema = baseExperienceSchema
  .partial()
  .refine((data) => !data.startDate || !data.endDate || data.endDate >= data.startDate, {
    message: "endDate must be on or after startDate",
    path: ["endDate"],
  });
