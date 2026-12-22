import { SkillCategory, SkillProficiency } from "@prisma/client";
import { z } from "zod";

export const listSkillsQuerySchema = z.object({
  category: z.nativeEnum(SkillCategory).optional(),
});

export const createSkillSchema = z.object({
  name: z.string().trim().min(1).max(100),
  category: z.nativeEnum(SkillCategory).optional(),
  proficiency: z.nativeEnum(SkillProficiency).nullable().optional(),
  yearsOfExperience: z.number().min(0).max(60).nullable().optional(),
  displayOrder: z.number().int().min(0).max(500).optional(),
});

export const updateSkillSchema = createSkillSchema.partial();
