import type { InterviewOutcome, InterviewType } from "@prisma/client";

export interface PrepChecklistItem {
  label: string;
  completed: boolean;
}

export interface InterviewDTO {
  id: string;
  jobApplicationId: string;
  roundTitle: string;
  type: InterviewType;
  scheduledAt: Date;
  durationMinutes: number | null;
  meetingUrl: string | null;
  location: string | null;
  interviewerNames: string[];
  notes: string | null;
  prepChecklist: PrepChecklistItem[] | null;
  outcome: InterviewOutcome;
  createdAt: Date;
  updatedAt: Date;
}

export interface ListInterviewsQuery {
  page?: number;
  limit?: number;
  jobApplicationId?: string;
  outcome?: InterviewOutcome;
  type?: InterviewType;
  upcoming?: boolean;
}

export interface CreateInterviewInput {
  jobApplicationId: string;
  roundTitle: string;
  type?: InterviewType;
  scheduledAt: Date;
  durationMinutes?: number | null;
  meetingUrl?: string | null;
  location?: string | null;
  interviewerNames?: string[];
  notes?: string | null;
  prepChecklist?: PrepChecklistItem[] | null;
  outcome?: InterviewOutcome;
}

export type UpdateInterviewInput = Partial<Omit<CreateInterviewInput, "jobApplicationId">>;
