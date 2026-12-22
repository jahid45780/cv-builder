import type { CVSectionType, CVStatus } from "@prisma/client";

export interface CVSectionDTO {
  id: string;
  cvId: string;
  type: CVSectionType;
  title: string;
  content: Record<string, unknown>;
  displayOrder: number;
  isVisible: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface CVDTO {
  id: string;
  userId: string;
  templateId: string;
  title: string;
  slug: string;
  summary: string | null;
  themeSettings: Record<string, unknown> | null;
  isDefault: boolean;
  status: CVStatus;
  version: number;
  createdAt: Date;
  updatedAt: Date;
  sections?: CVSectionDTO[];
}

export interface ListCVsQuery {
  status?: CVStatus;
  search?: string;
  page?: number;
  limit?: number;
}

export interface CreateCVInput {
  templateId: string;
  title: string;
  slug?: string;
  summary?: string | null;
  themeSettings?: Record<string, unknown> | null;
  isDefault?: boolean;
  status?: CVStatus;
}

export interface UpdateCVInput {
  templateId?: string;
  title?: string;
  slug?: string;
  summary?: string | null;
  themeSettings?: Record<string, unknown> | null;
  isDefault?: boolean;
  status?: CVStatus;
}

export interface CreateCVSectionInput {
  type: CVSectionType;
  title: string;
  content: Record<string, unknown>;
  displayOrder?: number;
  isVisible?: boolean;
}

export interface UpdateCVSectionInput {
  title?: string;
  content?: Record<string, unknown>;
  displayOrder?: number;
  isVisible?: boolean;
}

export interface ReorderCVSectionsInput {
  items: Array<{ id: string; displayOrder: number }>;
}
