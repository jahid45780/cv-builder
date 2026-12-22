import type { SavedJob } from "@prisma/client";
import type { SavedJobDTO } from "./saved-job.types";

export function toSavedJobDTO(savedJob: SavedJob): SavedJobDTO {
  return {
    id: savedJob.id,
    companyId: savedJob.companyId,
    companyName: savedJob.companyName,
    jobTitle: savedJob.jobTitle,
    jobUrl: savedJob.jobUrl,
    location: savedJob.location,
    employmentType: savedJob.employmentType,
    salaryMin: savedJob.salaryMin,
    salaryMax: savedJob.salaryMax,
    salaryCurrency: savedJob.salaryCurrency,
    source: savedJob.source,
    notes: savedJob.notes,
    createdAt: savedJob.createdAt,
    updatedAt: savedJob.updatedAt,
  };
}
