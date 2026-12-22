import { CVSectionType, CVStatus } from "@prisma/client";
import { z } from "zod";
import { paginationQuerySchema } from "../../utils/validation";

const jsonObjectSchema = z.record(z.string(), z.unknown());

export const listCVsQuerySchema = paginationQuerySchema.extend({
  status: z.nativeEnum(CVStatus).optional(),
  search: z.string().trim().min(1).max(120).optional(),
});

export const createCVSchema = z.object({
  templateId: z.string().uuid("templateId must be a valid UUID"),
  title: z.string().trim().min(2).max(180),
  slug: z.string().trim().min(1).max(180).optional(),
  summary: z.string().trim().max(5000).nullable().optional(),
  themeSettings: jsonObjectSchema.nullable().optional(),
  isDefault: z.boolean().optional(),
  status: z.nativeEnum(CVStatus).optional(),
});

export const updateCVSchema = z.object({
  templateId: z.string().uuid("templateId must be a valid UUID").optional(),
  title: z.string().trim().min(2).max(180).optional(),
  slug: z.string().trim().min(1).max(180).optional(),
  summary: z.string().trim().max(5000).nullable().optional(),
  themeSettings: jsonObjectSchema.nullable().optional(),
  isDefault: z.boolean().optional(),
  status: z.nativeEnum(CVStatus).optional(),
});

export const selectCVTemplateSchema = z.object({
  templateId: z.string().uuid("templateId must be a valid UUID"),
});

export const createCVSectionSchema = z.object({
  type: z.nativeEnum(CVSectionType),
  title: z.string().trim().min(1).max(120),
  content: jsonObjectSchema,
  displayOrder: z.number().int().min(0).max(500).optional(),
  isVisible: z.boolean().optional(),
});

export const updateCVSectionSchema = z.object({
  title: z.string().trim().min(1).max(120).optional(),
  content: jsonObjectSchema.optional(),
  displayOrder: z.number().int().min(0).max(500).optional(),
  isVisible: z.boolean().optional(),
});

export const reorderCVSectionsSchema = z.object({
  items: z
    .array(
      z.object({
        id: z.string().uuid(),
        displayOrder: z.number().int().min(0).max(500),
      })
    )
    .min(1)
    .max(100),
});

export const cvSectionParamsSchema = z.object({
  id: z.string().uuid("CV id must be a valid UUID"),
  sectionId: z.string().uuid("Section id must be a valid UUID"),
});
