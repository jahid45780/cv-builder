import type { ApplicationStatus, EmploymentType } from "@prisma/client";

export interface JobApplicationDTO {
  id: string;
  companyId: string | null;
  cvId: string | null;
  companyName: string;
  jobTitle: string;
  jobDescription: string | null;
  jobUrl: string | null;
  location: string | null;
  employmentType: EmploymentType | null;
  salaryMin: number | null;
  salaryMax: number | null;
  salaryCurrency: string | null;
  status: ApplicationStatus;
  positionOrder: number;
  appliedAt: Date | null;
  notes: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export type JobApplicationSortField = "createdAt" | "updatedAt" | "appliedAt" | "positionOrder";
export type SortDirection = "asc" | "desc";

export interface ListJobApplicationsQuery {
  page?: number;
  limit?: number;
  status?: ApplicationStatus;
  companyId?: string;
  employmentType?: EmploymentType;
  search?: string;
  sortBy?: JobApplicationSortField;
  sortOrder?: SortDirection;
}

export interface CreateJobApplicationInput {
  companyId?: string | null;
  cvId?: string | null;
  companyName: string;
  jobTitle: string;
  jobDescription?: string | null;
  jobUrl?: string | null;
  location?: string | null;
  employmentType?: EmploymentType | null;
  salaryMin?: number | null;
  salaryMax?: number | null;
  salaryCurrency?: string | null;
  status?: ApplicationStatus;
  positionOrder?: number;
  appliedAt?: Date | null;
  notes?: string | null;
}

export type UpdateJobApplicationInput = Partial<CreateJobApplicationInput>;

export interface UpdateJobApplicationStatusInput {
  status: ApplicationStatus;
  positionOrder?: number;
  appliedAt?: Date | null;
}
