import type {
  ApplicationStatus,
  CVStatus,
  GoalStatus,
  InterviewOutcome,
  InterviewType,
} from "@/types/api";
import { baseApi, buildQueryParams, unwrapData } from "./baseApi";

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

export interface ApplicationAnalyticsParams {
  days?: number;
}

export const analyticsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getAnalyticsOverview: builder.query<AnalyticsOverviewDTO, void>({
      query: () => "/analytics/overview",
      transformResponse: unwrapData<AnalyticsOverviewDTO>,
      providesTags: [{ type: "Analytics", id: "OVERVIEW" }],
    }),

    getCvAnalytics: builder.query<CVAnalyticsDTO, void>({
      query: () => "/analytics/cvs",
      transformResponse: unwrapData<CVAnalyticsDTO>,
      providesTags: [{ type: "Analytics", id: "CVS" }],
    }),

    getApplicationAnalytics: builder.query<
      ApplicationAnalyticsDTO,
      ApplicationAnalyticsParams | void
    >({
      query: (params) => ({
        url: "/analytics/applications",
        params: buildQueryParams(params ?? undefined),
      }),
      transformResponse: unwrapData<ApplicationAnalyticsDTO>,
      providesTags: [{ type: "Analytics", id: "APPLICATIONS" }],
    }),

    getInterviewAnalytics: builder.query<InterviewAnalyticsDTO, void>({
      query: () => "/analytics/interviews",
      transformResponse: unwrapData<InterviewAnalyticsDTO>,
      providesTags: [{ type: "Analytics", id: "INTERVIEWS" }],
    }),

    getCareerAnalytics: builder.query<CareerAnalyticsDTO, void>({
      query: () => "/analytics/career",
      transformResponse: unwrapData<CareerAnalyticsDTO>,
      providesTags: [{ type: "Analytics", id: "CAREER" }],
    }),
  }),
});

export const {
  useGetAnalyticsOverviewQuery,
  useGetCvAnalyticsQuery,
  useGetApplicationAnalyticsQuery,
  useGetInterviewAnalyticsQuery,
  useGetCareerAnalyticsQuery,
} = analyticsApi;
