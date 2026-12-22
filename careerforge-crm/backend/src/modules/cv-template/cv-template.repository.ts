import type { CVTemplate, Prisma } from "@prisma/client";
import { prisma } from "../../config/database";

export interface FindTemplatesParams {
  category?: string;
  search?: string;
  skip: number;
  take: number;
}

export class CVTemplateRepository {
  async findMany(params: FindTemplatesParams): Promise<{ items: CVTemplate[]; total: number }> {
    const where: Prisma.CVTemplateWhereInput = {
      isActive: true,
      ...(params.category ? { category: params.category } : {}),
      ...(params.search
        ? {
            OR: [
              { name: { contains: params.search, mode: "insensitive" } },
              { description: { contains: params.search, mode: "insensitive" } },
            ],
          }
        : {}),
    };

    const [items, total] = await Promise.all([
      prisma.cVTemplate.findMany({
        where,
        orderBy: { displayOrder: "asc" },
        skip: params.skip,
        take: params.take,
      }),
      prisma.cVTemplate.count({ where }),
    ]);

    return { items, total };
  }

  async findById(id: string): Promise<CVTemplate | null> {
    return prisma.cVTemplate.findFirst({ where: { id, isActive: true } });
  }

  async findByKey(key: string): Promise<CVTemplate | null> {
    return prisma.cVTemplate.findFirst({ where: { key, isActive: true } });
  }

  async findCategories(): Promise<string[]> {
    const rows = await prisma.cVTemplate.findMany({
      where: { isActive: true },
      select: { category: true },
      distinct: ["category"],
      orderBy: { category: "asc" },
    });
    return rows.map((row) => row.category);
  }
}
