import type { Skill, SkillCategory } from "@prisma/client";
import { prisma } from "../../config/database";
import type { CreateSkillInput, UpdateSkillInput } from "./skill.types";

export class SkillRepository {
  async findMany(userId: string, category?: SkillCategory): Promise<Skill[]> {
    return prisma.skill.findMany({
      where: { userId, ...(category ? { category } : {}) },
      orderBy: [{ category: "asc" }, { displayOrder: "asc" }, { name: "asc" }],
    });
  }

  async findByIdForUser(id: string, userId: string): Promise<Skill | null> {
    return prisma.skill.findFirst({ where: { id, userId } });
  }

  async create(userId: string, data: CreateSkillInput): Promise<Skill> {
    return prisma.skill.create({
      data: {
        userId,
        name: data.name,
        category: data.category ?? "TECHNICAL",
        proficiency: data.proficiency ?? null,
        yearsOfExperience: data.yearsOfExperience ?? null,
        displayOrder: data.displayOrder ?? 0,
      },
    });
  }

  async update(id: string, data: UpdateSkillInput): Promise<Skill> {
    return prisma.skill.update({ where: { id }, data });
  }

  async delete(id: string): Promise<void> {
    await prisma.skill.delete({ where: { id } });
  }
}
