import type { JobApplication } from "@prisma/client";
import type { JobApplicationDTO } from "./job-application.types";

export function toJobApplicationDTO(application: JobApplication): JobApplicationDTO {
  return {
    id: application.id,
    companyId: application.companyId,
    cvId: application.cvId,
    companyName: application.companyName,
    jobTitle: application.jobTitle,
    jobDescription: application.jobDescription,
    jobUrl: application.jobUrl,
    location: application.location,
    employmentType: application.employmentType,
    salaryMin: application.salaryMin,
    salaryMax: application.salaryMax,
    salaryCurrency: application.salaryCurrency,
    status: application.status,
    positionOrder: application.positionOrder,
    appliedAt: application.appliedAt,
    notes: application.notes,
    createdAt: application.createdAt,
    updatedAt: application.updatedAt,
  };
}
