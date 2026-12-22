import { Prisma, type CV, type CVSection, type CVStatus, type CVTemplate } from "@prisma/client";
import { prisma } from "../../config/database";
import type {
  CreateCVSectionInput,
  ReorderCVSectionsInput,
  UpdateCVInput,
  UpdateCVSectionInput,
} from "./cv.types";

export interface FindCVsParams {
  userId: string;
  status?: CVStatus;
  search?: string;
  skip: number;
  take: number;
}

export class CVRepository {
  async findMany(params: FindCVsParams): Promise<{ items: CV[]; total: number }> {
    const where: Prisma.CVWhereInput = {
      userId: params.userId,
      deletedAt: null,
      ...(params.status ? { status: params.status } : {}),
      ...(params.search
        ? {
            OR: [
              { title: { contains: params.search, mode: "insensitive" } },
              { summary: { contains: params.search, mode: "insensitive" } },
            ],
          }
        : {}),
    };

    const [items, total] = await Promise.all([
      prisma.cV.findMany({
        where,
        orderBy: [{ isDefault: "desc" }, { updatedAt: "desc" }],
        skip: params.skip,
        take: params.take,
      }),
      prisma.cV.count({ where }),
    ]);

    return { items, total };
  }

  async findByIdForUser(
    id: string,
    userId: string,
    includeSections = false
  ): Promise<(CV & { sections?: CVSection[] }) | null> {
    return prisma.cV.findFirst({
      where: { id, userId, deletedAt: null },
      include: includeSections ? { sections: { orderBy: { displayOrder: "asc" } } } : undefined,
    });
  }

  async findBySlugForUser(userId: string, slug: string): Promise<CV | null> {
    return prisma.cV.findFirst({
      where: { userId, slug },
    });
  }

  async findActiveTemplate(templateId: string): Promise<CVTemplate | null> {
    return prisma.cVTemplate.findFirst({
      where: { id: templateId, isActive: true },
    });
  }

  async create(data: {
    userId: string;
    templateId: string;
    title: string;
    slug: string;
    summary?: string | null;
    themeSettings?: Record<string, unknown> | null;
    isDefault: boolean;
    status: CVStatus;
  }): Promise<CV> {
    return prisma.$transaction(async (tx) => {
      if (data.isDefault) {
        await tx.cV.updateMany({
          where: { userId: data.userId, deletedAt: null, isDefault: true },
          data: { isDefault: false },
        });
      }

      return tx.cV.create({
        data: {
          userId: data.userId,
          templateId: data.templateId,
          title: data.title,
          slug: data.slug,
          summary: data.summary ?? null,
          themeSettings:
            data.themeSettings === undefined
              ? undefined
              : data.themeSettings === null
                ? Prisma.DbNull
                : (data.themeSettings as Prisma.InputJsonObject),
          isDefault: data.isDefault,
          status: data.status,
        },
      });
    });
  }

  async update(id: string, userId: string, data: UpdateCVInput): Promise<CV> {
    return prisma.$transaction(async (tx) => {
      if (data.isDefault === true) {
        await tx.cV.updateMany({
          where: { userId, deletedAt: null, isDefault: true, id: { not: id } },
          data: { isDefault: false },
        });
      }

      const themeSettings =
        data.themeSettings === undefined
          ? undefined
          : data.themeSettings === null
            ? Prisma.DbNull
            : (data.themeSettings as Prisma.InputJsonObject);

      return tx.cV.update({
        where: { id },
        data: {
          ...(data.templateId !== undefined ? { templateId: data.templateId } : {}),
          ...(data.title !== undefined ? { title: data.title } : {}),
          ...(data.slug !== undefined ? { slug: data.slug } : {}),
          ...(data.summary !== undefined ? { summary: data.summary } : {}),
          ...(themeSettings !== undefined ? { themeSettings } : {}),
          ...(data.isDefault !== undefined ? { isDefault: data.isDefault } : {}),
          ...(data.status !== undefined ? { status: data.status } : {}),
          version: { increment: 1 },
        },
      });
    });
  }

  async softDelete(id: string): Promise<CV> {
    return prisma.cV.update({
      where: { id },
      data: { deletedAt: new Date(), isDefault: false },
    });
  }

  async duplicate(
    source: CV & { sections: CVSection[] },
    newSlug: string,
    newTitle: string
  ): Promise<CV & { sections: CVSection[] }> {
    return prisma.$transaction(async (tx) => {
      const cloned = await tx.cV.create({
        data: {
          userId: source.userId,
          templateId: source.templateId,
          title: newTitle,
          slug: newSlug,
          summary: source.summary,
          themeSettings:
            source.themeSettings === null
              ? Prisma.DbNull
              : (source.themeSettings as Prisma.InputJsonValue),
          isDefault: false,
          status: "DRAFT",
          version: 1,
          sections: {
            create: source.sections.map((section) => ({
              type: section.type,
              title: section.title,
              content: section.content as Prisma.InputJsonValue,
              displayOrder: section.displayOrder,
              isVisible: section.isVisible,
            })),
          },
        },
        include: { sections: { orderBy: { displayOrder: "asc" } } },
      });
      return cloned;
    });
  }

  async findSection(sectionId: string, cvId: string): Promise<CVSection | null> {
    return prisma.cVSection.findFirst({ where: { id: sectionId, cvId } });
  }

  async createSection(cvId: string, data: CreateCVSectionInput): Promise<CVSection> {
    return prisma.cVSection.create({
      data: {
        cvId,
        type: data.type,
        title: data.title,
        content: data.content as Prisma.InputJsonObject,
        displayOrder: data.displayOrder ?? 0,
        isVisible: data.isVisible ?? true,
      },
    });
  }

  async updateSection(sectionId: string, data: UpdateCVSectionInput): Promise<CVSection> {
    return prisma.cVSection.update({
      where: { id: sectionId },
      data: {
        ...(data.title !== undefined ? { title: data.title } : {}),
        ...(data.content !== undefined ? { content: data.content as Prisma.InputJsonObject } : {}),
        ...(data.displayOrder !== undefined ? { displayOrder: data.displayOrder } : {}),
        ...(data.isVisible !== undefined ? { isVisible: data.isVisible } : {}),
      },
    });
  }

  async deleteSection(sectionId: string): Promise<void> {
    await prisma.cVSection.delete({ where: { id: sectionId } });
  }

  async countMatchingSections(cvId: string, ids: string[]): Promise<number> {
    return prisma.cVSection.count({
      where: { cvId, id: { in: ids } },
    });
  }

  async reorderSections(cvId: string, input: ReorderCVSectionsInput): Promise<CVSection[]> {
    return prisma.$transaction(async (tx) => {
      for (const item of input.items) {
        await tx.cVSection.update({
          where: { id: item.id },
          data: { displayOrder: item.displayOrder },
        });
      }
      return tx.cVSection.findMany({
        where: { cvId },
        orderBy: { displayOrder: "asc" },
      });
    });
  }
}
