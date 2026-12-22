import { ConflictError, NotFoundError } from "../../errors";
import type { PaginationMeta } from "../../types/api";
import { buildPaginationMeta, parsePagination } from "../../utils/pagination";
import { toCompanyDTO } from "./company.mapper";
import { CompanyRepository } from "./company.repository";
import type {
  CompanyDTO,
  CreateCompanyInput,
  ListCompaniesQuery,
  UpdateCompanyInput,
} from "./company.types";

export class CompanyService {
  constructor(private readonly repository: CompanyRepository = new CompanyRepository()) {}

  async listCompanies(
    userId: string,
    query: ListCompaniesQuery
  ): Promise<{ items: CompanyDTO[]; meta: PaginationMeta }> {
    const { page, limit, skip } = parsePagination(query.page, query.limit);
    const { items, total } = await this.repository.findMany(userId, query, skip, limit);
    return {
      items: items.map(toCompanyDTO),
      meta: buildPaginationMeta(total, page, limit),
    };
  }

  async getCompany(userId: string, id: string): Promise<CompanyDTO> {
    const company = await this.repository.findByIdForUser(id, userId);
    if (!company) {
      throw new NotFoundError("Company");
    }
    return toCompanyDTO(company);
  }

  async createCompany(userId: string, input: CreateCompanyInput): Promise<CompanyDTO> {
    const existing = await this.repository.findByNameForUser(input.name, userId);
    if (existing) {
      throw new ConflictError("A company with this name already exists");
    }
    const created = await this.repository.create(userId, input);
    return toCompanyDTO(created);
  }

  async updateCompany(userId: string, id: string, input: UpdateCompanyInput): Promise<CompanyDTO> {
    const existing = await this.repository.findByIdForUser(id, userId);
    if (!existing) {
      throw new NotFoundError("Company");
    }

    if (input.name && input.name.toLowerCase() !== existing.name.toLowerCase()) {
      const duplicate = await this.repository.findByNameForUser(input.name, userId);
      if (duplicate && duplicate.id !== id) {
        throw new ConflictError("A company with this name already exists");
      }
    }

    const updated = await this.repository.update(id, input);
    return toCompanyDTO(updated);
  }

  async deleteCompany(userId: string, id: string): Promise<void> {
    const existing = await this.repository.findByIdForUser(id, userId);
    if (!existing) {
      throw new NotFoundError("Company");
    }
    await this.repository.softDelete(id);
  }
}
