import { BadRequestError, ConflictError, NotFoundError } from "../../errors";
import type { PaginationMeta } from "../../types/api";
import { buildPaginationMeta, parsePagination } from "../../utils/pagination";
import { toSavedJobDTO } from "./saved-job.mapper";
import { SavedJobRepository } from "./saved-job.repository";
import type {
  CreateSavedJobInput,
  ListSavedJobsQuery,
  SavedJobDTO,
  UpdateSavedJobInput,
} from "./saved-job.types";

export class SavedJobService {
  constructor(private readonly repository: SavedJobRepository = new SavedJobRepository()) {}

  private async ensureOwnedCompany(userId: string, companyId?: string | null): Promise<void> {
    if (!companyId) {
      return;
    }
    const ownedCompany = await this.repository.findOwnedCompanyId(companyId, userId);
    if (!ownedCompany) {
      throw new NotFoundError("Company");
    }
  }

  async listSavedJobs(
    userId: string,
    query: ListSavedJobsQuery
  ): Promise<{ items: SavedJobDTO[]; meta: PaginationMeta }> {
    const { page, limit, skip } = parsePagination(query.page, query.limit);
    const { items, total } = await this.repository.findMany(userId, query, skip, limit);
    return {
      items: items.map(toSavedJobDTO),
      meta: buildPaginationMeta(total, page, limit),
    };
  }

  async getSavedJob(userId: string, id: string): Promise<SavedJobDTO> {
    const savedJob = await this.repository.findByIdForUser(id, userId);
    if (!savedJob) {
      throw new NotFoundError("Saved job");
    }
    return toSavedJobDTO(savedJob);
  }

  async createSavedJob(userId: string, input: CreateSavedJobInput): Promise<SavedJobDTO> {
    await this.ensureOwnedCompany(userId, input.companyId);

    if (input.jobUrl) {
      const duplicate = await this.repository.findByUrlForUser(input.jobUrl, userId);
      if (duplicate) {
        throw new ConflictError("A saved job with this URL already exists");
      }
    }

    const created = await this.repository.create(userId, input);
    return toSavedJobDTO(created);
  }

  async updateSavedJob(
    userId: string,
    id: string,
    input: UpdateSavedJobInput
  ): Promise<SavedJobDTO> {
    const existing = await this.repository.findByIdForUser(id, userId);
    if (!existing) {
      throw new NotFoundError("Saved job");
    }

    const effectiveMin = input.salaryMin !== undefined ? input.salaryMin : existing.salaryMin;
    const effectiveMax = input.salaryMax !== undefined ? input.salaryMax : existing.salaryMax;
    if (effectiveMin !== null && effectiveMax !== null && effectiveMin > effectiveMax) {
      throw new BadRequestError("Minimum salary cannot exceed maximum salary");
    }

    await this.ensureOwnedCompany(userId, input.companyId);

    if (input.jobUrl && input.jobUrl !== existing.jobUrl) {
      const duplicate = await this.repository.findByUrlForUser(input.jobUrl, userId);
      if (duplicate && duplicate.id !== id) {
        throw new ConflictError("A saved job with this URL already exists");
      }
    }

    const updated = await this.repository.update(id, input);
    return toSavedJobDTO(updated);
  }

  async deleteSavedJob(userId: string, id: string): Promise<void> {
    const existing = await this.repository.findByIdForUser(id, userId);
    if (!existing) {
      throw new NotFoundError("Saved job");
    }
    await this.repository.delete(id);
  }
}
