import { ApplicationStatus, EmploymentType } from "@prisma/client";
import { z } from "zod";
import { isoDateSchema, paginationQuerySchema, safeHttpUrlSchema } from "../../utils/validation";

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

export const listJobApplicationsQuerySchema = paginationQuerySchema.extend({
  status: z.nativeEnum(ApplicationStatus).optional(),
  companyId: z.string().uuid("Company ID must be a valid UUID").optional(),
  employmentType: z.nativeEnum(EmploymentType).optional(),
  search: z.string().trim().min(1).max(120).optional(),
  sortBy: z.enum(["createdAt", "updatedAt", "appliedAt", "positionOrder"]).optional(),
  sortOrder: z.enum(["asc", "desc"]).optional(),
});

const jobApplicationBaseSchema = z.object({
  companyId: z.string().uuid("Company ID must be a valid UUID").nullable().optional(),
  cvId: z.string().uuid("CV ID must be a valid UUID").nullable().optional(),
  companyName: z.string().trim().min(1, "Company name is required").max(180),
  jobTitle: z.string().trim().min(1, "Job title is required").max(200),
  jobDescription: z.string().trim().max(20000).nullable().optional(),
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
  status: z.nativeEnum(ApplicationStatus).optional(),
  positionOrder: z.number().int().min(0).max(100_000).optional(),
  appliedAt: isoDateSchema.nullable().optional(),
  notes: z.string().trim().max(10000).nullable().optional(),
});

export const createJobApplicationSchema = jobApplicationBaseSchema.refine(salaryRangeRefine, {
  message: "Minimum salary cannot exceed maximum salary",
  path: ["salaryMin"],
});

export const updateJobApplicationSchema = jobApplicationBaseSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided to update the job application",
  })
  .refine(salaryRangeRefine, {
    message: "Minimum salary cannot exceed maximum salary",
    path: ["salaryMin"],
  });

export const updateJobApplicationStatusSchema = z.object({
  status: z.nativeEnum(ApplicationStatus),
  positionOrder: z.number().int().min(0).max(100_000).optional(),
  appliedAt: isoDateSchema.nullable().optional(),
});
