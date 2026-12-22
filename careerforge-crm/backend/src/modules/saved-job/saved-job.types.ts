import type { EmploymentType } from "@prisma/client";

export interface SavedJobDTO {
  id: string;
  companyId: string | null;
  companyName: string;
  jobTitle: string;
  jobUrl: string | null;
  location: string | null;
  employmentType: EmploymentType | null;
  salaryMin: number | null;
  salaryMax: number | null;
  salaryCurrency: string | null;
  source: string | null;
  notes: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export type SavedJobSortField = "createdAt" | "updatedAt" | "companyName" | "jobTitle";
export type SavedJobSortOrder = "asc" | "desc";

export interface ListSavedJobsQuery {
  page?: number;
  limit?: number;
  companyId?: string;
  employmentType?: EmploymentType;
  source?: string;
  search?: string;
  sortBy?: SavedJobSortField;
  sortOrder?: SavedJobSortOrder;
}

export interface CreateSavedJobInput {
  companyId?: string | null;
  companyName: string;
  jobTitle: string;
  jobUrl?: string | null;
  location?: string | null;
  employmentType?: EmploymentType | null;
  salaryMin?: number | null;
  salaryMax?: number | null;
  salaryCurrency?: string | null;
  source?: string | null;
  notes?: string | null;
}

export type UpdateSavedJobInput = Partial<CreateSavedJobInput>;
