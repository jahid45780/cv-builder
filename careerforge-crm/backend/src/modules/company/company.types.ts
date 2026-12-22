export interface CompanyDTO {
  id: string;
  name: string;
  website: string | null;
  industry: string | null;
  location: string | null;
  contactName: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  notes: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface ListCompaniesQuery {
  page?: number;
  limit?: number;
  search?: string;
  industry?: string;
}

export interface CreateCompanyInput {
  name: string;
  website?: string | null;
  industry?: string | null;
  location?: string | null;
  contactName?: string | null;
  contactEmail?: string | null;
  contactPhone?: string | null;
  notes?: string | null;
}

export type UpdateCompanyInput = Partial<CreateCompanyInput>;
