export interface CVTemplateDTO {
  id: string;
  key: string;
  name: string;
  description: string | null;
  category: string;
  previewImageUrl: string | null;
  layoutConfig: Record<string, unknown>;
  isSystem: boolean;
  isActive: boolean;
  displayOrder: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface ListTemplatesQuery {
  category?: string;
  search?: string;
  page?: number;
  limit?: number;
}
