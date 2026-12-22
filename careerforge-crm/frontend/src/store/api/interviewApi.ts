import type {
  ApiSuccessResponse,
  InterviewOutcome,
  InterviewType,
  PaginatedResult,
  PaginationQuery,
} from "@/types/api";
import { baseApi, buildQueryParams, unwrapData, unwrapPaginated } from "./baseApi";

export interface PrepChecklistItem {
  label: string;
  completed: boolean;
}

export interface InterviewDTO {
  id: string;
  jobApplicationId: string;
  roundTitle: string;
  type: InterviewType;
  scheduledAt: string;
  durationMinutes: number | null;
  meetingUrl: string | null;
  location: string | null;
  interviewerNames: string[];
  notes: string | null;
  prepChecklist: PrepChecklistItem[] | null;
  outcome: InterviewOutcome;
  createdAt: string;
  updatedAt: string;
}

export interface ListInterviewsParams extends PaginationQuery {
  jobApplicationId?: string;
  outcome?: InterviewOutcome;
  type?: InterviewType;
  upcoming?: boolean;
}

export interface CreateInterviewRequest {
  jobApplicationId: string;
  roundTitle: string;
  type?: InterviewType;
  scheduledAt: string;
  durationMinutes?: number | null;
  meetingUrl?: string | null;
  location?: string | null;
  interviewerNames?: string[];
  notes?: string | null;
  prepChecklist?: PrepChecklistItem[] | null;
  outcome?: InterviewOutcome;
}

export interface UpdateInterviewRequest {
  id: string;
  body: Partial<Omit<CreateInterviewRequest, "jobApplicationId">>;
}

export interface UpdateInterviewPrepChecklistRequest {
  id: string;
  prepChecklist: PrepChecklistItem[] | null;
}

export const interviewApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getInterviews: builder.query<PaginatedResult<InterviewDTO>, ListInterviewsParams | void>({
      query: (params) => ({
        url: "/interviews",
        params: buildQueryParams(params ?? undefined),
      }),
      transformResponse: (response: ApiSuccessResponse<InterviewDTO[]>) =>
        unwrapPaginated(response),
      providesTags: (result) =>
        result
          ? [
              ...result.items.map((interview) => ({
                type: "Interview" as const,
                id: interview.id,
              })),
              { type: "Interview", id: "LIST" },
            ]
          : [{ type: "Interview", id: "LIST" }],
    }),

    getInterviewById: builder.query<InterviewDTO, string>({
      query: (id) => `/interviews/${id}`,
      transformResponse: unwrapData<InterviewDTO>,
      providesTags: (_result, _error, id) => [{ type: "Interview", id }],
    }),

    createInterview: builder.mutation<InterviewDTO, CreateInterviewRequest>({
      query: (body) => ({
        url: "/interviews",
        method: "POST",
        body,
      }),
      transformResponse: unwrapData<InterviewDTO>,
      invalidatesTags: [{ type: "Interview", id: "LIST" }, "Analytics"],
    }),

    updateInterview: builder.mutation<InterviewDTO, UpdateInterviewRequest>({
      query: ({ id, body }) => ({
        url: `/interviews/${id}`,
        method: "PATCH",
        body,
      }),
      transformResponse: unwrapData<InterviewDTO>,
      invalidatesTags: (_result, _error, { id }) => [
        { type: "Interview", id },
        { type: "Interview", id: "LIST" },
        "Analytics",
      ],
    }),

    updateInterviewPrepChecklist: builder.mutation<
      InterviewDTO,
      UpdateInterviewPrepChecklistRequest
    >({
      query: ({ id, prepChecklist }) => ({
        url: `/interviews/${id}`,
        method: "PATCH",
        body: { prepChecklist },
      }),
      transformResponse: unwrapData<InterviewDTO>,
      invalidatesTags: (_result, _error, { id }) => [
        { type: "Interview", id },
        { type: "Interview", id: "LIST" },
      ],
    }),

    deleteInterview: builder.mutation<{ id: string }, string>({
      query: (id) => ({
        url: `/interviews/${id}`,
        method: "DELETE",
      }),
      transformResponse: unwrapData<{ id: string }>,
      invalidatesTags: (_result, _error, id) => [
        { type: "Interview", id },
        { type: "Interview", id: "LIST" },
        "Analytics",
      ],
    }),
  }),
});

export const {
  useGetInterviewsQuery,
  useGetInterviewByIdQuery,
  useCreateInterviewMutation,
  useUpdateInterviewMutation,
  useUpdateInterviewPrepChecklistMutation,
  useDeleteInterviewMutation,
} = interviewApi;
