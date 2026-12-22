import { NotFoundError } from "../../errors";
import type { PaginationMeta } from "../../types/api";
import { buildPaginationMeta, parsePagination } from "../../utils/pagination";
import { toInterviewDTO } from "./interview.mapper";
import { InterviewRepository } from "./interview.repository";
import type {
  CreateInterviewInput,
  InterviewDTO,
  ListInterviewsQuery,
  UpdateInterviewInput,
} from "./interview.types";

export class InterviewService {
  constructor(private readonly repository: InterviewRepository = new InterviewRepository()) {}

  async listInterviews(
    userId: string,
    query: ListInterviewsQuery
  ): Promise<{ items: InterviewDTO[]; meta: PaginationMeta }> {
    const { page, limit, skip } = parsePagination(query.page, query.limit);
    const { items, total } = await this.repository.findMany(userId, query, skip, limit);
    return {
      items: items.map(toInterviewDTO),
      meta: buildPaginationMeta(total, page, limit),
    };
  }

  async getInterview(userId: string, id: string): Promise<InterviewDTO> {
    const interview = await this.repository.findByIdForUser(id, userId);
    if (!interview) {
      throw new NotFoundError("Interview");
    }
    return toInterviewDTO(interview);
  }

  async createInterview(userId: string, input: CreateInterviewInput): Promise<InterviewDTO> {
    const ownedApplication = await this.repository.findOwnedJobApplicationId(
      input.jobApplicationId,
      userId
    );
    if (!ownedApplication) {
      throw new NotFoundError("Job application");
    }

    const created = await this.repository.create(userId, input);
    return toInterviewDTO(created);
  }

  async updateInterview(
    userId: string,
    id: string,
    input: UpdateInterviewInput
  ): Promise<InterviewDTO> {
    const existing = await this.repository.findByIdForUser(id, userId);
    if (!existing) {
      throw new NotFoundError("Interview");
    }

    const updated = await this.repository.update(id, input);
    return toInterviewDTO(updated);
  }

  async deleteInterview(userId: string, id: string): Promise<void> {
    const existing = await this.repository.findByIdForUser(id, userId);
    if (!existing) {
      throw new NotFoundError("Interview");
    }
    await this.repository.softDelete(id);
  }
}
