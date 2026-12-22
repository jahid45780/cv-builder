import type { ApiSuccessResponse, GoalStatus, PaginatedResult, PaginationQuery } from "@/types/api";
import { baseApi, buildQueryParams, unwrapData, unwrapPaginated } from "./baseApi";

export interface CareerMilestoneDTO {
  id: string;
  goalId: string;
  title: string;
  description: string | null;
  dueDate: string | null;
  isCompleted: boolean;
  completedAt: string | null;
  displayOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface CareerGoalDTO {
  id: string;
  title: string;
  description: string | null;
  category: string | null;
  status: GoalStatus;
  progressPercent: number;
  targetDate: string | null;
  completedAt: string | null;
  milestones?: CareerMilestoneDTO[];
  createdAt: string;
  updatedAt: string;
}

export interface CareerProgressSummaryDTO {
  totalGoals: number;
  goalsByStatus: Record<GoalStatus, number>;
  averageProgressPercent: number;
  totalMilestones: number;
  completedMilestones: number;
}

export interface ListGoalsParams extends PaginationQuery {
  status?: GoalStatus;
  category?: string;
}

export interface CreateGoalRequest {
  title: string;
  description?: string | null;
  category?: string | null;
  status?: GoalStatus;
  progressPercent?: number;
  targetDate?: string | null;
}

export interface UpdateGoalRequest {
  id: string;
  body: Partial<CreateGoalRequest>;
}

export interface CreateMilestoneRequest {
  goalId: string;
  title: string;
  description?: string | null;
  dueDate?: string | null;
  isCompleted?: boolean;
  displayOrder?: number;
}

export interface UpdateMilestoneRequest {
  id: string;
  goalId: string;
  body: Partial<Omit<CreateMilestoneRequest, "goalId">>;
}

export interface DeleteMilestoneRequest {
  id: string;
  goalId: string;
}

export const careerApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getCareerProgress: builder.query<CareerProgressSummaryDTO, void>({
      query: () => "/career/progress",
      transformResponse: unwrapData<CareerProgressSummaryDTO>,
      providesTags: [{ type: "CareerGoal", id: "PROGRESS" }],
    }),

    getCareerGoals: builder.query<PaginatedResult<CareerGoalDTO>, ListGoalsParams | void>({
      query: (params) => ({
        url: "/career/goals",
        params: buildQueryParams(params ?? undefined),
      }),
      transformResponse: (response: ApiSuccessResponse<CareerGoalDTO[]>) =>
        unwrapPaginated(response),
      providesTags: (result) =>
        result
          ? [
              ...result.items.map((goal) => ({ type: "CareerGoal" as const, id: goal.id })),
              { type: "CareerGoal", id: "LIST" },
            ]
          : [{ type: "CareerGoal", id: "LIST" }],
    }),

    getCareerGoalById: builder.query<CareerGoalDTO, string>({
      query: (id) => `/career/goals/${id}`,
      transformResponse: unwrapData<CareerGoalDTO>,
      providesTags: (_result, _error, id) => [{ type: "CareerGoal", id }],
    }),

    createCareerGoal: builder.mutation<CareerGoalDTO, CreateGoalRequest>({
      query: (body) => ({
        url: "/career/goals",
        method: "POST",
        body,
      }),
      transformResponse: unwrapData<CareerGoalDTO>,
      invalidatesTags: [
        { type: "CareerGoal", id: "LIST" },
        { type: "CareerGoal", id: "PROGRESS" },
        "Analytics",
      ],
    }),

    updateCareerGoal: builder.mutation<CareerGoalDTO, UpdateGoalRequest>({
      query: ({ id, body }) => ({
        url: `/career/goals/${id}`,
        method: "PATCH",
        body,
      }),
      transformResponse: unwrapData<CareerGoalDTO>,
      invalidatesTags: (_result, _error, { id }) => [
        { type: "CareerGoal", id },
        { type: "CareerGoal", id: "LIST" },
        { type: "CareerGoal", id: "PROGRESS" },
        "Analytics",
      ],
    }),

    deleteCareerGoal: builder.mutation<{ id: string }, string>({
      query: (id) => ({
        url: `/career/goals/${id}`,
        method: "DELETE",
      }),
      transformResponse: unwrapData<{ id: string }>,
      invalidatesTags: (_result, _error, id) => [
        { type: "CareerGoal", id },
        { type: "CareerGoal", id: "LIST" },
        { type: "CareerGoal", id: "PROGRESS" },
        { type: "CareerMilestone", id: `GOAL_${id}` },
        "Analytics",
      ],
    }),

    getGoalMilestones: builder.query<CareerMilestoneDTO[], string>({
      query: (goalId) => `/career/goals/${goalId}/milestones`,
      transformResponse: unwrapData<CareerMilestoneDTO[]>,
      providesTags: (result, _error, goalId) =>
        result
          ? [
              ...result.map((milestone) => ({
                type: "CareerMilestone" as const,
                id: milestone.id,
              })),
              { type: "CareerMilestone", id: `GOAL_${goalId}` },
            ]
          : [{ type: "CareerMilestone", id: `GOAL_${goalId}` }],
    }),

    createMilestone: builder.mutation<CareerMilestoneDTO, CreateMilestoneRequest>({
      query: (body) => ({
        url: "/career/milestones",
        method: "POST",
        body,
      }),
      transformResponse: unwrapData<CareerMilestoneDTO>,
      invalidatesTags: (_result, _error, { goalId }) => [
        { type: "CareerMilestone", id: `GOAL_${goalId}` },
        { type: "CareerGoal", id: goalId },
        { type: "CareerGoal", id: "LIST" },
        { type: "CareerGoal", id: "PROGRESS" },
        "Analytics",
      ],
    }),

    updateMilestone: builder.mutation<CareerMilestoneDTO, UpdateMilestoneRequest>({
      query: ({ id, body }) => ({
        url: `/career/milestones/${id}`,
        method: "PATCH",
        body,
      }),
      transformResponse: unwrapData<CareerMilestoneDTO>,
      invalidatesTags: (_result, _error, { id, goalId }) => [
        { type: "CareerMilestone", id },
        { type: "CareerMilestone", id: `GOAL_${goalId}` },
        { type: "CareerGoal", id: goalId },
        { type: "CareerGoal", id: "LIST" },
        { type: "CareerGoal", id: "PROGRESS" },
        "Analytics",
      ],
    }),

    deleteMilestone: builder.mutation<{ id: string }, DeleteMilestoneRequest>({
      query: ({ id }) => ({
        url: `/career/milestones/${id}`,
        method: "DELETE",
      }),
      transformResponse: unwrapData<{ id: string }>,
      invalidatesTags: (_result, _error, { id, goalId }) => [
        { type: "CareerMilestone", id },
        { type: "CareerMilestone", id: `GOAL_${goalId}` },
        { type: "CareerGoal", id: goalId },
        { type: "CareerGoal", id: "LIST" },
        { type: "CareerGoal", id: "PROGRESS" },
        "Analytics",
      ],
    }),
  }),
});

export const {
  useGetCareerProgressQuery,
  useGetCareerGoalsQuery,
  useGetCareerGoalByIdQuery,
  useCreateCareerGoalMutation,
  useUpdateCareerGoalMutation,
  useDeleteCareerGoalMutation,
  useGetGoalMilestonesQuery,
  useCreateMilestoneMutation,
  useUpdateMilestoneMutation,
  useDeleteMilestoneMutation,
} = careerApi;
