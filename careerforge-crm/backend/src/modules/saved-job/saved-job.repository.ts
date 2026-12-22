import type { Prisma, SavedJob } from "@prisma/client";
import { prisma } from "../../config/database";
import type {
  CreateSavedJobInput,
  ListSavedJobsQuery,
  SavedJobSortField,
  UpdateSavedJobInput,
} from "./saved-job.types";

export interface PaginatedSavedJobsResult {
  items: SavedJob[];
  total: number;
}

const SORT_FIELD_MAP: Record<SavedJobSortField, keyof Prisma.SavedJobOrderByWithRelationInput> = {
  createdAt: "createdAt",
  updatedAt: "updatedAt",
  companyName: "companyName",
  jobTitle: "jobTitle",
};

export class SavedJobRepository {
  async findMany(
    userId: string,
    query: ListSavedJobsQuery,
    skip: number,
    take: number
  ): Promise<PaginatedSavedJobsResult> {
    const where: Prisma.SavedJobWhereInput = {
      userId,
      ...(query.companyId ? { companyId: query.companyId } : {}),
      ...(query.employmentType ? { employmentType: query.employmentType } : {}),
      ...(query.source ? { source: { equals: query.source, mode: "insensitive" } } : {}),
      ...(query.search
        ? {
            OR: [
              { companyName: { contains: query.search, mode: "insensitive" } },
              { jobTitle: { contains: query.search, mode: "insensitive" } },
              { location: { contains: query.search, mode: "insensitive" } },
              { source: { contains: query.search, mode: "insensitive" } },
            ],
          }
        : {}),
    };

    const sortField = SORT_FIELD_MAP[query.sortBy ?? "createdAt"];
    const sortOrder =
      query.sortOrder ?? (sortField === "createdAt" || sortField === "updatedAt" ? "desc" : "asc");

    const [items, total] = await prisma.$transaction([
      prisma.savedJob.findMany({
        where,
        orderBy: [{ [sortField]: sortOrder }, { createdAt: "desc" }],
        skip,
        take,
      }),
      prisma.savedJob.count({ where }),
    ]);

    return { items, total };
  }

  async findByIdForUser(id: string, userId: string): Promise<SavedJob | null> {
    return prisma.savedJob.findFirst({
      where: { id, userId },
    });
  }

  async findByUrlForUser(jobUrl: string, userId: string): Promise<SavedJob | null> {
    return prisma.savedJob.findUnique({
      where: { userId_jobUrl: { userId, jobUrl } },
    });
  }

  async findOwnedCompanyId(companyId: string, userId: string): Promise<string | null> {
    const company = await prisma.company.findFirst({
      where: { id: companyId, userId, deletedAt: null },
      select: { id: true },
    });
    return company?.id ?? null;
  }

  async create(userId: string, data: CreateSavedJobInput): Promise<SavedJob> {
    return prisma.savedJob.create({
      data: {
        userId,
        companyId: data.companyId ?? null,
        companyName: data.companyName,
        jobTitle: data.jobTitle,
        jobUrl: data.jobUrl ?? null,
        location: data.location ?? null,
        employmentType: data.employmentType ?? null,
        salaryMin: data.salaryMin ?? null,
        salaryMax: data.salaryMax ?? null,
        salaryCurrency: data.salaryCurrency ?? null,
        source: data.source ?? null,
        notes: data.notes ?? null,
      },
    });
  }

  async update(id: string, data: UpdateSavedJobInput): Promise<SavedJob> {
    return prisma.savedJob.update({
      where: { id },
      data,
    });
  }

  async delete(id: string): Promise<void> {
    await prisma.savedJob.delete({
      where: { id },
    });
  }
}
