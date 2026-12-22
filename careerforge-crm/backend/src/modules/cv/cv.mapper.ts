import type { CV, CVSection } from "@prisma/client";
import type { CVDTO, CVSectionDTO } from "./cv.types";

function asJsonRecord(value: unknown): Record<string, unknown> | null {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return null;
}

export function toCVSectionDTO(section: CVSection): CVSectionDTO {
  return {
    id: section.id,
    cvId: section.cvId,
    type: section.type,
    title: section.title,
    content: asJsonRecord(section.content) ?? {},
    displayOrder: section.displayOrder,
    isVisible: section.isVisible,
    createdAt: section.createdAt,
    updatedAt: section.updatedAt,
  };
}

export function toCVDTO(cv: CV & { sections?: CVSection[] }): CVDTO {
  return {
    id: cv.id,
    userId: cv.userId,
    templateId: cv.templateId,
    title: cv.title,
    slug: cv.slug,
    summary: cv.summary,
    themeSettings: asJsonRecord(cv.themeSettings),
    isDefault: cv.isDefault,
    status: cv.status,
    version: cv.version,
    createdAt: cv.createdAt,
    updatedAt: cv.updatedAt,
    ...(cv.sections ? { sections: cv.sections.map(toCVSectionDTO) } : {}),
  };
}
