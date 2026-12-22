import type {
  ApplicationStatus,
  CVStatus,
  GoalStatus,
  InterviewOutcome,
  InterviewType,
} from "@prisma/client";

export interface AnalyticsOverviewDTO {
  cvs: {
    total: number;
    published: number;
  };
  applications: {
    total: number;
    active: number;
    offers: number;
  };
  interviews: {
    total: number;
    upcoming: number;
    passed: number;
  };
  career: {
    totalGoals: number;
    completedGoals: number;
    averageProgressPercent: number;
  };
  companiesCount: number;
  skillsCount: number;
}

export interface CVAnalyticsDTO {
  total: number;
  byStatus: Record<CVStatus, number>;
  defaultCvId: string | null;
}

export interface ApplicationAnalyticsDTO {
  total: number;
  byStatus: Record<ApplicationStatus, number>;
  pipeline: Array<{ status: ApplicationStatus; count: number }>;
  appliedLast30Days: number;
  responseRatePercent: number;
}

export interface InterviewAnalyticsDTO {
  total: number;
  upcoming: number;
  past: number;
  byOutcome: Record<InterviewOutcome, number>;
  byType: Record<InterviewType, number>;
}

export interface CareerAnalyticsDTO {
  totalGoals: number;
  byStatus: Record<GoalStatus, number>;
  averageProgressPercent: number;
  totalMilestones: number;
  completedMilestones: number;
  milestoneCompletionPercent: number;
}
