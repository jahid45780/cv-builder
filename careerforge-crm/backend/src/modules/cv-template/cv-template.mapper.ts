import type { CVTemplate } from "@prisma/client";
import type { CVTemplateDTO } from "./cv-template.types";

export function toCVTemplateDTO(template: CVTemplate): CVTemplateDTO {
  return {
    id: template.id,
    key: template.key,
    name: template.name,
    description: template.description,
    category: template.category,
    previewImageUrl: template.previewImageUrl,
    layoutConfig:
      template.layoutConfig &&
      typeof template.layoutConfig === "object" &&
      !Array.isArray(template.layoutConfig)
        ? (template.layoutConfig as Record<string, unknown>)
        : {},
    isSystem: template.isSystem,
    isActive: template.isActive,
    displayOrder: template.displayOrder,
    createdAt: template.createdAt,
    updatedAt: template.updatedAt,
  };
}
