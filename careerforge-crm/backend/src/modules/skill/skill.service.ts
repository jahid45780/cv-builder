import { NotFoundError } from "../../errors";
import { toSkillDTO } from "./skill.mapper";
import { SkillRepository } from "./skill.repository";
import type { CreateSkillInput, ListSkillsQuery, SkillDTO, UpdateSkillInput } from "./skill.types";

export class SkillService {
  constructor(private readonly repository: SkillRepository = new SkillRepository()) {}

  async listSkills(userId: string, query: ListSkillsQuery): Promise<SkillDTO[]> {
    const items = await this.repository.findMany(userId, query.category);
    return items.map(toSkillDTO);
  }

  async createSkill(userId: string, input: CreateSkillInput): Promise<SkillDTO> {
    const created = await this.repository.create(userId, input);
    return toSkillDTO(created);
  }

  async updateSkill(userId: string, id: string, input: UpdateSkillInput): Promise<SkillDTO> {
    const existing = await this.repository.findByIdForUser(id, userId);
    if (!existing) {
      throw new NotFoundError("Skill");
    }
    const updated = await this.repository.update(id, input);
    return toSkillDTO(updated);
  }

  async deleteSkill(userId: string, id: string): Promise<void> {
    const existing = await this.repository.findByIdForUser(id, userId);
    if (!existing) {
      throw new NotFoundError("Skill");
    }
    await this.repository.delete(id);
  }
}
