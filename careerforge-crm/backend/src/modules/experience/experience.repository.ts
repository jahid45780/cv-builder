import type { WorkExperience } from "@prisma/client";
import { prisma } from "../../config/database";
import type { CreateExperienceInput, UpdateExperienceInput } from "./experience.types";

export class ExperienceRepository {
  async findMany(userId: string): Promise<WorkExperience[]> {
    return prisma.workExperience.findMany({
      where: { userId },
      orderBy: [{ displayOrder: "asc" }, { startDate: "desc" }],
    });
  }

  async findByIdForUser(id: string, userId: string): Promise<WorkExperience | null> {
    return prisma.workExperience.findFirst({ where: { id, userId } });
  }

  async create(userId: string, data: CreateExperienceInput): Promise<WorkExperience> {
    return prisma.workExperience.create({
      data: {
        userId,
        companyName: data.companyName,
        jobTitle: data.jobTitle,
        location: data.location ?? null,
        employmentType: data.employmentType ?? null,
        startDate: data.startDate,
        endDate: data.endDate ?? null,
        isCurrent: data.isCurrent ?? false,
        summary: data.summary ?? null,
        highlights: data.highlights ?? [],
        displayOrder: data.displayOrder ?? 0,
      },
    });
  }

  async update(id: string, data: UpdateExperienceInput): Promise<WorkExperience> {
    return prisma.workExperience.update({ where: { id }, data });
  }

  async delete(id: string): Promise<void> {
    await prisma.workExperience.delete({ where: { id } });
  }
}
