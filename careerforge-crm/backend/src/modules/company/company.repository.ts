import type { Company, Prisma } from "@prisma/client";
import { prisma } from "../../config/database";
import type { CreateCompanyInput, ListCompaniesQuery, UpdateCompanyInput } from "./company.types";

export interface PaginatedCompaniesResult {
  items: Company[];
  total: number;
}

export class CompanyRepository {
  async findMany(
    userId: string,
    query: ListCompaniesQuery,
    skip: number,
    take: number
  ): Promise<PaginatedCompaniesResult> {
    const where: Prisma.CompanyWhereInput = {
      userId,
      deletedAt: null,
      ...(query.industry ? { industry: { equals: query.industry, mode: "insensitive" } } : {}),
      ...(query.search
        ? {
            OR: [
              { name: { contains: query.search, mode: "insensitive" } },
              { industry: { contains: query.search, mode: "insensitive" } },
              { location: { contains: query.search, mode: "insensitive" } },
            ],
          }
        : {}),
    };

    const [items, total] = await prisma.$transaction([
      prisma.company.findMany({
        where,
        orderBy: [{ name: "asc" }],
        skip,
        take,
      }),
      prisma.company.count({ where }),
    ]);

    return { items, total };
  }

  async findByIdForUser(id: string, userId: string): Promise<Company | null> {
    return prisma.company.findFirst({
      where: { id, userId, deletedAt: null },
    });
  }

  async findByNameForUser(name: string, userId: string): Promise<Company | null> {
    return prisma.company.findFirst({
      where: {
        userId,
        deletedAt: null,
        name: { equals: name, mode: "insensitive" },
      },
    });
  }

  async create(userId: string, data: CreateCompanyInput): Promise<Company> {
    return prisma.company.create({
      data: {
        userId,
        name: data.name,
        website: data.website ?? null,
        industry: data.industry ?? null,
        location: data.location ?? null,
        contactName: data.contactName ?? null,
        contactEmail: data.contactEmail ?? null,
        contactPhone: data.contactPhone ?? null,
        notes: data.notes ?? null,
      },
    });
  }

  async update(id: string, data: UpdateCompanyInput): Promise<Company> {
    return prisma.company.update({
      where: { id },
      data,
    });
  }

  async softDelete(id: string): Promise<void> {
    await prisma.company.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }
}
