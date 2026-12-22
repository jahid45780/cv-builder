import type { WorkExperience } from "@prisma/client";
import type { WorkExperienceDTO } from "./experience.types";

export function toWorkExperienceDTO(record: WorkExperience): WorkExperienceDTO {
  return {
    id: record.id,
    userId: record.userId,
    companyName: record.companyName,
    jobTitle: record.jobTitle,
    location: record.location,
    employmentType: record.employmentType,
    startDate: record.startDate,
    endDate: record.endDate,
    isCurrent: record.isCurrent,
    summary: record.summary,
    highlights: record.highlights,
    displayOrder: record.displayOrder,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  };
}
