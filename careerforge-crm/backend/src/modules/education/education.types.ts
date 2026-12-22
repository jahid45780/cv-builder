export interface EducationDTO {
  id: string;
  userId: string;
  institution: string;
  degree: string;
  fieldOfStudy: string | null;
  location: string | null;
  startDate: Date;
  endDate: Date | null;
  isCurrent: boolean;
  gpa: string | null;
  description: string | null;
  displayOrder: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateEducationInput {
  institution: string;
  degree: string;
  fieldOfStudy?: string | null;
  location?: string | null;
  startDate: Date;
  endDate?: Date | null;
  isCurrent?: boolean;
  gpa?: string | null;
  description?: string | null;
  displayOrder?: number;
}

export type UpdateEducationInput = Partial<CreateEducationInput>;
