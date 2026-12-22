import crypto from "crypto";
import { BadRequestError, ConflictError, NotFoundError } from "../../errors";
import type { PaginationMeta } from "../../types/api";
import { buildPaginationMeta, parsePagination } from "../../utils/pagination";
import { toSlug } from "../../utils/slug";
import { toCVDTO, toCVSectionDTO } from "./cv.mapper";
import { CVRepository } from "./cv.repository";
import type {
  CreateCVInput,
  CreateCVSectionInput,
  CVDTO,
  CVSectionDTO,
  ListCVsQuery,
  ReorderCVSectionsInput,
  UpdateCVInput,
  UpdateCVSectionInput,
} from "./cv.types";

export class CVService {
  constructor(private readonly repository: CVRepository = new CVRepository()) {}

  async listCVs(
    userId: string,
    query: ListCVsQuery
  ): Promise<{ items: CVDTO[]; meta: PaginationMeta }> {
    const { page, limit, skip } = parsePagination(query.page, query.limit);
    const { items, total } = await this.repository.findMany({
      userId,
      status: query.status,
      search: query.search,
      skip,
      take: limit,
    });

    return {
      items: items.map(toCVDTO),
      meta: buildPaginationMeta(total, page, limit),
    };
  }

  async getCVById(userId: string, cvId: string): Promise<CVDTO> {
    const cv = await this.repository.findByIdForUser(cvId, userId, true);
    if (!cv) {
      throw new NotFoundError("CV");
    }
    return toCVDTO(cv);
  }

  async createCV(userId: string, input: CreateCVInput): Promise<CVDTO> {
    const template = await this.repository.findActiveTemplate(input.templateId);
    if (!template) {
      throw new BadRequestError("Selected CV template does not exist or is inactive");
    }

    const baseSlug = toSlug(input.slug ?? input.title);
    const slug = await this.resolveUniqueSlug(userId, baseSlug, Boolean(input.slug));

    const created = await this.repository.create({
      userId,
      templateId: input.templateId,
      title: input.title,
      slug,
      summary: input.summary,
      themeSettings: input.themeSettings,
      isDefault: input.isDefault ?? false,
      status: input.status ?? "DRAFT",
    });

    return toCVDTO(created);
  }

  async updateCV(userId: string, cvId: string, input: UpdateCVInput): Promise<CVDTO> {
    const existing = await this.repository.findByIdForUser(cvId, userId);
    if (!existing) {
      throw new NotFoundError("CV");
    }

    if (input.templateId) {
      const template = await this.repository.findActiveTemplate(input.templateId);
      if (!template) {
        throw new BadRequestError("Selected CV template does not exist or is inactive");
      }
    }

    let nextSlug: string | undefined;
    if (input.slug) {
      nextSlug = toSlug(input.slug);
      if (nextSlug !== existing.slug) {
        const collision = await this.repository.findBySlugForUser(userId, nextSlug);
        if (collision && collision.id !== cvId) {
          throw new ConflictError("A CV with this slug already exists");
        }
      }
    }

    const updated = await this.repository.update(cvId, userId, {
      ...input,
      ...(nextSlug ? { slug: nextSlug } : {}),
    });
    return toCVDTO(updated);
  }

  async selectTemplate(userId: string, cvId: string, templateId: string): Promise<CVDTO> {
    return this.updateCV(userId, cvId, { templateId });
  }

  async deleteCV(userId: string, cvId: string): Promise<void> {
    const existing = await this.repository.findByIdForUser(cvId, userId);
    if (!existing) {
      throw new NotFoundError("CV");
    }
    await this.repository.softDelete(cvId);
  }

  async duplicateCV(userId: string, cvId: string): Promise<CVDTO> {
    const source = await this.repository.findByIdForUser(cvId, userId, true);
    if (!source) {
      throw new NotFoundError("CV");
    }

    const newTitle = `${source.title} (Copy)`.slice(0, 180);
    const suffix = crypto.randomBytes(3).toString("hex");
    const newSlug = `${toSlug(source.slug).slice(0, 130)}-${suffix}`;

    const duplicated = await this.repository.duplicate(
      { ...source, sections: source.sections ?? [] },
      newSlug,
      newTitle
    );
    return toCVDTO(duplicated);
  }

  async addSection(
    userId: string,
    cvId: string,
    input: CreateCVSectionInput
  ): Promise<CVSectionDTO> {
    const cv = await this.repository.findByIdForUser(cvId, userId);
    if (!cv) {
      throw new NotFoundError("CV");
    }
    const created = await this.repository.createSection(cvId, input);
    return toCVSectionDTO(created);
  }

  async updateSection(
    userId: string,
    cvId: string,
    sectionId: string,
    input: UpdateCVSectionInput
  ): Promise<CVSectionDTO> {
    const cv = await this.repository.findByIdForUser(cvId, userId);
    if (!cv) {
      throw new NotFoundError("CV");
    }
    const section = await this.repository.findSection(sectionId, cvId);
    if (!section) {
      throw new NotFoundError("CV section");
    }
    const updated = await this.repository.updateSection(sectionId, input);
    return toCVSectionDTO(updated);
  }

  async deleteSection(userId: string, cvId: string, sectionId: string): Promise<void> {
    const cv = await this.repository.findByIdForUser(cvId, userId);
    if (!cv) {
      throw new NotFoundError("CV");
    }
    const section = await this.repository.findSection(sectionId, cvId);
    if (!section) {
      throw new NotFoundError("CV section");
    }
    await this.repository.deleteSection(sectionId);
  }

  async reorderSections(
    userId: string,
    cvId: string,
    input: ReorderCVSectionsInput
  ): Promise<CVSectionDTO[]> {
    const cv = await this.repository.findByIdForUser(cvId, userId);
    if (!cv) {
      throw new NotFoundError("CV");
    }

    const uniqueIds = [...new Set(input.items.map((item) => item.id))];
    if (uniqueIds.length !== input.items.length) {
      throw new BadRequestError("Duplicate section identifiers are not allowed");
    }

    const matchCount = await this.repository.countMatchingSections(cvId, uniqueIds);
    if (matchCount !== uniqueIds.length) {
      throw new BadRequestError("One or more sections do not belong to this CV");
    }

    const ordered = await this.repository.reorderSections(cvId, input);
    return ordered.map(toCVSectionDTO);
  }

  private async resolveUniqueSlug(
    userId: string,
    baseSlug: string,
    explicitSlug: boolean
  ): Promise<string> {
    const existing = await this.repository.findBySlugForUser(userId, baseSlug);
    if (!existing) {
      return baseSlug;
    }
    if (explicitSlug) {
      throw new ConflictError("A CV with this slug already exists");
    }
    return `${baseSlug.slice(0, 130)}-${crypto.randomBytes(3).toString("hex")}`;
  }
}
