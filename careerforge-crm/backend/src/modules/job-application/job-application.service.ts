import { BadRequestError, NotFoundError } from "../../errors";
import type { PaginationMeta } from "../../types/api";
import { buildPaginationMeta, parsePagination } from "../../utils/pagination";
import { toJobApplicationDTO } from "./job-application.mapper";
import { JobApplicationRepository } from "./job-application.repository";
import type {
  CreateJobApplicationInput,
  JobApplicationDTO,
  ListJobApplicationsQuery,
  UpdateJobApplicationInput,
  UpdateJobApplicationStatusInput,
} from "./job-application.types";

export class JobApplicationService {
  constructor(
    private readonly repository: JobApplicationRepository = new JobApplicationRepository()
  ) {}

  private async ensureOwnedReferences(
    userId: string,
    companyId?: string | null,
    cvId?: string | null
  ): Promise<void> {
    if (companyId) {
      const ownedCompany = await this.repository.findOwnedCompanyId(companyId, userId);
      if (!ownedCompany) {
        throw new NotFoundError("Company");
      }
    }

    if (cvId) {
      const ownedCv = await this.repository.findOwnedCvId(cvId, userId);
      if (!ownedCv) {
        throw new NotFoundError("CV");
      }
    }
  }

  async listApplications(
    userId: string,
    query: ListJobApplicationsQuery
  ): Promise<{ items: JobApplicationDTO[]; meta: PaginationMeta }> {
    const { page, limit, skip } = parsePagination(query.page, query.limit);
    const { items, total } = await this.repository.findMany(userId, query, skip, limit);
    return {
      items: items.map(toJobApplicationDTO),
      meta: buildPaginationMeta(total, page, limit),
    };
  }

  async getApplication(userId: string, id: string): Promise<JobApplicationDTO> {
    const application = await this.repository.findByIdForUser(id, userId);
    if (!application) {
      throw new NotFoundError("Job application");
    }
    return toJobApplicationDTO(application);
  }

  async createApplication(
    userId: string,
    input: CreateJobApplicationInput
  ): Promise<JobApplicationDTO> {
    await this.ensureOwnedReferences(userId, input.companyId, input.cvId);

    const status = input.status ?? "WISHLIST";
    const appliedAt =
      input.appliedAt !== undefined ? input.appliedAt : status === "APPLIED" ? new Date() : null;

    const created = await this.repository.create(userId, {
      ...input,
      status,
      appliedAt,
    });
    return toJobApplicationDTO(created);
  }

  async updateApplication(
    userId: string,
    id: string,
    input: UpdateJobApplicationInput
  ): Promise<JobApplicationDTO> {
    const existing = await this.repository.findByIdForUser(id, userId);
    if (!existing) {
      throw new NotFoundError("Job application");
    }

    const effectiveMin = input.salaryMin !== undefined ? input.salaryMin : existing.salaryMin;
    const effectiveMax = input.salaryMax !== undefined ? input.salaryMax : existing.salaryMax;
    if (effectiveMin !== null && effectiveMax !== null && effectiveMin > effectiveMax) {
      throw new BadRequestError("Minimum salary cannot exceed maximum salary");
    }

    await this.ensureOwnedReferences(userId, input.companyId, input.cvId);

    const appliedAt =
      input.appliedAt !== undefined
        ? input.appliedAt
        : input.status === "APPLIED" && existing.appliedAt === null
          ? new Date()
          : undefined;

    const updated = await this.repository.update(id, {
      ...input,
      ...(appliedAt !== undefined ? { appliedAt } : {}),
    });
    return toJobApplicationDTO(updated);
  }

  async updateApplicationStatus(
    userId: string,
    id: string,
    input: UpdateJobApplicationStatusInput
  ): Promise<JobApplicationDTO> {
    const existing = await this.repository.findByIdForUser(id, userId);
    if (!existing) {
      throw new NotFoundError("Job application");
    }

    const appliedAt =
      input.appliedAt !== undefined
        ? input.appliedAt
        : input.status === "APPLIED" && existing.appliedAt === null
          ? new Date()
          : undefined;

    const updated = await this.repository.updateStatus(id, {
      status: input.status,
      positionOrder: input.positionOrder,
      ...(appliedAt !== undefined ? { appliedAt } : {}),
    });
    return toJobApplicationDTO(updated);
  }

  async deleteApplication(userId: string, id: string): Promise<void> {
    const existing = await this.repository.findByIdForUser(id, userId);
    if (!existing) {
      throw new NotFoundError("Job application");
    }
    await this.repository.softDelete(id);
  }
}
