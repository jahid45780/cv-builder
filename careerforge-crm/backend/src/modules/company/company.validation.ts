import { z } from "zod";
import { paginationQuerySchema, safeHttpUrlSchema } from "../../utils/validation";

export const listCompaniesQuerySchema = paginationQuerySchema.extend({
  search: z.string().trim().min(1).max(120).optional(),
  industry: z.string().trim().min(1).max(120).optional(),
});

export const createCompanySchema = z.object({
  name: z.string().trim().min(1, "Company name is required").max(180),
  website: safeHttpUrlSchema.nullable().optional(),
  industry: z.string().trim().min(1).max(120).nullable().optional(),
  location: z.string().trim().min(1).max(180).nullable().optional(),
  contactName: z.string().trim().min(1).max(150).nullable().optional(),
  contactEmail: z
    .string()
    .trim()
    .email("Contact email must be valid")
    .max(255)
    .nullable()
    .optional(),
  contactPhone: z.string().trim().min(1).max(40).nullable().optional(),
  notes: z.string().trim().max(5000).nullable().optional(),
});

export const updateCompanySchema = createCompanySchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided to update the company",
  });
