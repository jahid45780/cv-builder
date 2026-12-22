import { NotFoundError } from "../../errors";
import { toEducationDTO } from "./education.mapper";
import { EducationRepository } from "./education.repository";
import type { CreateEducationInput, EducationDTO, UpdateEducationInput } from "./education.types";

export class EducationService {
  constructor(private readonly repository: EducationRepository = new EducationRepository()) {}

  async listEducation(userId: string): Promise<EducationDTO[]> {
    const items = await this.repository.findMany(userId);
    return items.map(toEducationDTO);
  }

  async createEducation(userId: string, input: CreateEducationInput): Promise<EducationDTO> {
    const created = await this.repository.create(userId, input);
    return toEducationDTO(created);
  }

  async updateEducation(
    userId: string,
    id: string,
    input: UpdateEducationInput
  ): Promise<EducationDTO> {
    const existing = await this.repository.findByIdForUser(id, userId);
    if (!existing) {
      throw new NotFoundError("Education record");
    }
    const updated = await this.repository.update(id, input);
    return toEducationDTO(updated);
  }

  async deleteEducation(userId: string, id: string): Promise<void> {
    const existing = await this.repository.findByIdForUser(id, userId);
    if (!existing) {
      throw new NotFoundError("Education record");
    }
    await this.repository.delete(id);
  }
}
