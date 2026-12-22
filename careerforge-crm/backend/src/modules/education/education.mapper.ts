import type { Education } from "@prisma/client";
import type { EducationDTO } from "./education.types";

export function toEducationDTO(record: Education): EducationDTO {
  return {
    id: record.id,
    userId: record.userId,
    institution: record.institution,
    degree: record.degree,
    fieldOfStudy: record.fieldOfStudy,
    location: record.location,
    startDate: record.startDate,
    endDate: record.endDate,
    isCurrent: record.isCurrent,
    gpa: record.gpa,
    description: record.description,
    displayOrder: record.displayOrder,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  };
}
