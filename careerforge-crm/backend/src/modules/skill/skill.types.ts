import type { SkillCategory, SkillProficiency } from "@prisma/client";

export interface SkillDTO {
  id: string;
  userId: string;
  name: string;
  category: SkillCategory;
  proficiency: SkillProficiency | null;
  yearsOfExperience: number | null;
  displayOrder: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface ListSkillsQuery {
  category?: SkillCategory;
}

export interface CreateSkillInput {
  name: string;
  category?: SkillCategory;
  proficiency?: SkillProficiency | null;
  yearsOfExperience?: number | null;
  displayOrder?: number;
}

export interface UpdateSkillInput {
  name?: string;
  category?: SkillCategory;
  proficiency?: SkillProficiency | null;
  yearsOfExperience?: number | null;
  displayOrder?: number;
}
