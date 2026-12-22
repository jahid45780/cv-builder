import type { EmploymentType } from "@prisma/client";

export interface WorkExperienceDTO {
  id: string;
  userId: string;
  companyName: string;
  jobTitle: string;
  location: string | null;
  employmentType: EmploymentType | null;
  startDate: Date;
  endDate: Date | null;
  isCurrent: boolean;
  summary: string | null;
  highlights: string[];
  displayOrder: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateExperienceInput {
  companyName: string;
  jobTitle: string;
  location?: string | null;
  employmentType?: EmploymentType | null;
  startDate: Date;
  endDate?: Date | null;
  isCurrent?: boolean;
  summary?: string | null;
  highlights?: string[];
  displayOrder?: number;
}

export type UpdateExperienceInput = Partial<CreateExperienceInput>;
