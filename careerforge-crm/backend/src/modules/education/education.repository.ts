import type { Education } from "@prisma/client";
import { prisma } from "../../config/database";
import type { CreateEducationInput, UpdateEducationInput } from "./education.types";

export class EducationRepository {
  async findMany(userId: string): Promise<Education[]> {
    return prisma.education.findMany({
      where: { userId },
      orderBy: [{ displayOrder: "asc" }, { startDate: "desc" }],
    });
  }

  async findByIdForUser(id: string, userId: string): Promise<Education | null> {
    return prisma.education.findFirst({ where: { id, userId } });
  }

  async create(userId: string, data: CreateEducationInput): Promise<Education> {
    return prisma.education.create({
      data: {
        userId,
        institution: data.institution,
        degree: data.degree,
        fieldOfStudy: data.fieldOfStudy ?? null,
        location: data.location ?? null,
        startDate: data.startDate,
        endDate: data.endDate ?? null,
        isCurrent: data.isCurrent ?? false,
        gpa: data.gpa ?? null,
        description: data.description ?? null,
        displayOrder: data.displayOrder ?? 0,
      },
    });
  }

  async update(id: string, data: UpdateEducationInput): Promise<Education> {
    return prisma.education.update({ where: { id }, data });
  }

  async delete(id: string): Promise<void> {
    await prisma.education.delete({ where: { id } });
  }
}
