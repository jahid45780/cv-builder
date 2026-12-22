import { EmploymentType } from "@prisma/client";
import { z } from "zod";
import { paginationQuerySchema, safeHttpUrlSchema } from "../../utils/validation";

const salaryRangeRefine = (data: { salaryMin?: number | null; salaryMax?: number | null }) => {
  if (
    data.salaryMin !== undefined &&
    data.salaryMin !== null &&
    data.salaryMax !== undefined &&
    data.salaryMax !== null
  ) {
    return data.salaryMin <= data.salaryMax;
  }
  return true;
};

export const listSavedJobsQuerySchema = paginationQuerySchema.extend({
  companyId: z.string().uuid("Company ID must be a valid UUID").optional(),
  employmentType: z.nativeEnum(EmploymentType).optional(),
  source: z.string().trim().min(1).max(100).optional(),
  search: z.string().trim().min(1).max(120).optional(),
  sortBy: z.enum(["createdAt", "updatedAt", "companyName", "jobTitle"]).optional(),
  sortOrder: z.enum(["asc", "desc"]).optional(),
});

const savedJobBaseSchema = z.object({
  companyId: z.string().uuid("Company ID must be a valid UUID").nullable().optional(),
  companyName: z.string().trim().min(1, "Company name is required").max(180),
  jobTitle: z.string().trim().min(1, "Job title is required").max(200),
  jobUrl: safeHttpUrlSchema.nullable().optional(),
  location: z.string().trim().min(1).max(180).nullable().optional(),
  employmentType: z.nativeEnum(EmploymentType).nullable().optional(),
  salaryMin: z.number().int().min(0).max(100_000_000).nullable().optional(),
  salaryMax: z.number().int().min(0).max(100_000_000).nullable().optional(),
  salaryCurrency: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{3}$/, "Salary currency must be a 3-letter ISO code")
    .nullable()
    .optional(),
  source: z.string().trim().min(1).max(100).nullable().optional(),
  notes: z.string().trim().max(10000).nullable().optional(),
});

export const createSavedJobSchema = savedJobBaseSchema.refine(salaryRangeRefine, {
  message: "Minimum salary cannot exceed maximum salary",
  path: ["salaryMin"],
});

export const updateSavedJobSchema = savedJobBaseSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided to update the saved job",
  })
  .refine(salaryRangeRefine, {
    message: "Minimum salary cannot exceed maximum salary",
    path: ["salaryMin"],
  });
