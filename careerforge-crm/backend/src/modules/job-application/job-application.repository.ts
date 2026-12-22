import type { JobApplication, Prisma } from "@prisma/client";
import { prisma } from "../../config/database";
import type {
  CreateJobApplicationInput,
  JobApplicationSortField,
  ListJobApplicationsQuery,
  UpdateJobApplicationInput,
  UpdateJobApplicationStatusInput,
} from "./job-application.types";

export interface PaginatedJobApplicationsResult {
  items: JobApplication[];
  total: number;
}

const SORT_FIELD_MAP: Record<
  JobApplicationSortField,
  keyof Prisma.JobApplicationOrderByWithRelationInput
> = {
  createdAt: "createdAt",
  updatedAt: "updatedAt",
  appliedAt: "appliedAt",
  positionOrder: "positionOrder",
};

export class JobApplicationRepository {
  async findMany(
    userId: string,
    query: ListJobApplicationsQuery,
    skip: number,
    take: number
  ): Promise<PaginatedJobApplicationsResult> {
    const where: Prisma.JobApplicationWhereInput = {
      userId,
      deletedAt: null,
      ...(query.status ? { status: query.status } : {}),
      ...(query.companyId ? { companyId: query.companyId } : {}),
      ...(query.employmentType ? { employmentType: query.employmentType } : {}),
      ...(query.search
        ? {
            OR: [
              { companyName: { contains: query.search, mode: "insensitive" } },
              { jobTitle: { contains: query.search, mode: "insensitive" } },
              { location: { contains: query.search, mode: "insensitive" } },
            ],
          }
        : {}),
    };

    const sortField = SORT_FIELD_MAP[query.sortBy ?? "createdAt"];
    const sortOrder = query.sortOrder ?? (sortField === "positionOrder" ? "asc" : "desc");

    const [items, total] = await prisma.$transaction([
      prisma.jobApplication.findMany({
        where,
        orderBy: [{ [sortField]: sortOrder }, { createdAt: "desc" }],
        skip,
        take,
      }),
      prisma.jobApplication.count({ where }),
    ]);

    return { items, total };
  }

  async findByIdForUser(id: string, userId: string): Promise<JobApplication | null> {
    return prisma.jobApplication.findFirst({
      where: { id, userId, deletedAt: null },
    });
  }

  async findOwnedCompanyId(companyId: string, userId: string): Promise<string | null> {
    const company = await prisma.company.findFirst({
      where: { id: companyId, userId, deletedAt: null },
      select: { id: true },
    });
    return company?.id ?? null;
  }

  async findOwnedCvId(cvId: string, userId: string): Promise<string | null> {
    const cv = await prisma.cV.findFirst({
      where: { id: cvId, userId, deletedAt: null },
      select: { id: true },
    });
    return cv?.id ?? null;
  }

  async create(userId: string, data: CreateJobApplicationInput): Promise<JobApplication> {
    return prisma.jobApplication.create({
      data: {
        userId,
        companyId: data.companyId ?? null,
        cvId: data.cvId ?? null,
        companyName: data.companyName,
        jobTitle: data.jobTitle,
        jobDescription: data.jobDescription ?? null,
        jobUrl: data.jobUrl ?? null,
        location: data.location ?? null,
        employmentType: data.employmentType ?? null,
        salaryMin: data.salaryMin ?? null,
        salaryMax: data.salaryMax ?? null,
        salaryCurrency: data.salaryCurrency ?? null,
        status: data.status ?? "WISHLIST",
        positionOrder: data.positionOrder ?? 0,
        appliedAt: data.appliedAt ?? null,
        notes: data.notes ?? null,
      },
    });
  }

  async update(id: string, data: UpdateJobApplicationInput): Promise<JobApplication> {
    return prisma.jobApplication.update({
      where: { id },
      data,
    });
  }

  async updateStatus(
    id: string,
    data: UpdateJobApplicationStatusInput & { appliedAt?: Date | null }
  ): Promise<JobApplication> {
    return prisma.jobApplication.update({
      where: { id },
      data: {
        status: data.status,
        ...(data.positionOrder !== undefined ? { positionOrder: data.positionOrder } : {}),
        ...(data.appliedAt !== undefined ? { appliedAt: data.appliedAt } : {}),
      },
    });
  }

  async softDelete(id: string): Promise<void> {
    await prisma.jobApplication.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }
}
