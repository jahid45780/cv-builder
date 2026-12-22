import type { Skill } from "@prisma/client";
import type { SkillDTO } from "./skill.types";

export function toSkillDTO(skill: Skill): SkillDTO {
  return {
    id: skill.id,
    userId: skill.userId,
    name: skill.name,
    category: skill.category,
    proficiency: skill.proficiency,
    yearsOfExperience: skill.yearsOfExperience,
    displayOrder: skill.displayOrder,
    createdAt: skill.createdAt,
    updatedAt: skill.updatedAt,
  };
}
