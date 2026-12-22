import { NotFoundError } from "../../errors";
import type { PaginationMeta } from "../../types/api";
import { buildPaginationMeta, parsePagination } from "../../utils/pagination";
import { toCVTemplateDTO } from "./cv-template.mapper";
import { CVTemplateRepository } from "./cv-template.repository";
import type { CVTemplateDTO, ListTemplatesQuery } from "./cv-template.types";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export class CVTemplateService {
  constructor(private readonly repository: CVTemplateRepository = new CVTemplateRepository()) {}

  async listTemplates(
    query: ListTemplatesQuery
  ): Promise<{ items: CVTemplateDTO[]; meta: PaginationMeta }> {
    const { page, limit, skip } = parsePagination(query.page, query.limit);
    const { items, total } = await this.repository.findMany({
      category: query.category,
      search: query.search,
      skip,
      take: limit,
    });

    return {
      items: items.map(toCVTemplateDTO),
      meta: buildPaginationMeta(total, page, limit),
    };
  }

  async getTemplateByIdOrKey(idOrKey: string): Promise<CVTemplateDTO> {
    const template = UUID_REGEX.test(idOrKey)
      ? await this.repository.findById(idOrKey)
      : await this.repository.findByKey(idOrKey);

    if (!template) {
      throw new NotFoundError("CV template");
    }
    return toCVTemplateDTO(template);
  }

  async listCategories(): Promise<string[]> {
    return this.repository.findCategories();
  }
}
