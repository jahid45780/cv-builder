import { NotFoundError } from "../../errors";
import { toWorkExperienceDTO } from "./experience.mapper";
import { ExperienceRepository } from "./experience.repository";
import type {
  CreateExperienceInput,
  UpdateExperienceInput,
  WorkExperienceDTO,
} from "./experience.types";

export class ExperienceService {
  constructor(private readonly repository: ExperienceRepository = new ExperienceRepository()) {}

  async listExperiences(userId: string): Promise<WorkExperienceDTO[]> {
    const items = await this.repository.findMany(userId);
    return items.map(toWorkExperienceDTO);
  }

  async createExperience(userId: string, input: CreateExperienceInput): Promise<WorkExperienceDTO> {
    const created = await this.repository.create(userId, input);
    return toWorkExperienceDTO(created);
  }

  async updateExperience(
    userId: string,
    id: string,
    input: UpdateExperienceInput
  ): Promise<WorkExperienceDTO> {
    const existing = await this.repository.findByIdForUser(id, userId);
    if (!existing) {
      throw new NotFoundError("Work experience");
    }
    const updated = await this.repository.update(id, input);
    return toWorkExperienceDTO(updated);
  }

  async deleteExperience(userId: string, id: string): Promise<void> {
    const existing = await this.repository.findByIdForUser(id, userId);
    if (!existing) {
      throw new NotFoundError("Work experience");
    }
    await this.repository.delete(id);
  }
}
