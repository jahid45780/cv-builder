import type { Interview } from "@prisma/client";
import type { InterviewDTO, PrepChecklistItem } from "./interview.types";

function parseChecklist(raw: unknown): PrepChecklistItem[] | null {
  if (!Array.isArray(raw)) {
    return null;
  }
  const items: PrepChecklistItem[] = [];
  for (const entry of raw) {
    if (
      typeof entry === "object" &&
      entry !== null &&
      "label" in entry &&
      "completed" in entry &&
      typeof entry.label === "string" &&
      typeof entry.completed === "boolean"
    ) {
      items.push({ label: entry.label, completed: entry.completed });
    }
  }
  return items;
}

export function toInterviewDTO(interview: Interview): InterviewDTO {
  return {
    id: interview.id,
    jobApplicationId: interview.jobApplicationId,
    roundTitle: interview.roundTitle,
    type: interview.type,
    scheduledAt: interview.scheduledAt,
    durationMinutes: interview.durationMinutes,
    meetingUrl: interview.meetingUrl,
    location: interview.location,
    interviewerNames: interview.interviewerNames,
    notes: interview.notes,
    prepChecklist: parseChecklist(interview.prepChecklist),
    outcome: interview.outcome,
    createdAt: interview.createdAt,
    updatedAt: interview.updatedAt,
  };
}
