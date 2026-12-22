import type {
  ApiSuccessResponse,
  ApplicationStatus,
  EmploymentType,
  PaginatedResult,
  PaginationQuery,
  SortDirection,
} from "@/types/api";
import { baseApi, buildQueryParams, unwrapData, unwrapPaginated } from "./baseApi";

export type JobApplicationSortField = "createdAt" | "updatedAt" | "appliedAt" | "positionOrder";

export interface JobApplicationDTO {
  id: string;
  companyId: string | null;
  cvId: string | null;
  companyName: string;
  jobTitle: string;
  jobDescription: string | null;
  jobUrl: string | null;
  location: string | null;
  employmentType: EmploymentType | null;
  salaryMin: number | null;
  salaryMax: number | null;
  salaryCurrency: string | null;
  status: ApplicationStatus;
  positionOrder: number;
  appliedAt: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ListApplicationsParams extends PaginationQuery {
  status?: ApplicationStatus;
  companyId?: string;
  employmentType?: EmploymentType;
  search?: string;
  sortBy?: JobApplicationSortField;
  sortOrder?: SortDirection;
}

export interface CreateApplicationRequest {
  companyId?: string | null;
  cvId?: string | null;
  companyName: string;
  jobTitle: string;
  jobDescription?: string | null;
  jobUrl?: string | null;
  location?: string | null;
  employmentType?: EmploymentType | null;
  salaryMin?: number | null;
  salaryMax?: number | null;
  salaryCurrency?: string | null;
  status?: ApplicationStatus;
  positionOrder?: number;
  appliedAt?: string | null;
  notes?: string | null;
}

export interface UpdateApplicationRequest {
  id: string;
  body: Partial<CreateApplicationRequest>;
}

export interface UpdateApplicationStatusRequest {
  id: string;
  body: {
    status: ApplicationStatus;
    positionOrder?: number;
    appliedAt?: string | null;
  };
}

export const applicationApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getApplications: builder.query<
      PaginatedResult<JobApplicationDTO>,
      ListApplicationsParams | void
    >({
      query: (params) => ({
        url: "/job-applications",
        params: buildQueryParams(params ?? undefined),
      }),
      transformResponse: (response: ApiSuccessResponse<JobApplicationDTO[]>) =>
        unwrapPaginated(response),
      providesTags: (result) =>
        result
          ? [
              ...result.items.map((app) => ({ type: "Application" as const, id: app.id })),
              { type: "Application", id: "LIST" },
            ]
          : [{ type: "Application", id: "LIST" }],
    }),

    getApplicationById: builder.query<JobApplicationDTO, string>({
      query: (id) => `/job-applications/${id}`,
      transformResponse: unwrapData<JobApplicationDTO>,
      providesTags: (_result, _error, id) => [{ type: "Application", id }],
    }),

    createApplication: builder.mutation<JobApplicationDTO, CreateApplicationRequest>({
      query: (body) => ({
        url: "/job-applications",
        method: "POST",
        body,
      }),
      transformResponse: unwrapData<JobApplicationDTO>,
      invalidatesTags: [{ type: "Application", id: "LIST" }, "Analytics"],
    }),

    updateApplication: builder.mutation<JobApplicationDTO, UpdateApplicationRequest>({
      query: ({ id, body }) => ({
        url: `/job-applications/${id}`,
        method: "PATCH",
        body,
      }),
      transformResponse: unwrapData<JobApplicationDTO>,
      invalidatesTags: (_result, _error, { id }) => [
        { type: "Application", id },
        { type: "Application", id: "LIST" },
        "Analytics",
      ],
    }),

    updateApplicationStatus: builder.mutation<JobApplicationDTO, UpdateApplicationStatusRequest>({
      query: ({ id, body }) => ({
        url: `/job-applications/${id}/status`,
        method: "PATCH",
        body,
      }),
      transformResponse: unwrapData<JobApplicationDTO>,
      invalidatesTags: (_result, _error, { id }) => [
        { type: "Application", id },
        { type: "Application", id: "LIST" },
        "Analytics",
      ],
    }),

    deleteApplication: builder.mutation<{ id: string }, string>({
      query: (id) => ({
        url: `/job-applications/${id}`,
        method: "DELETE",
      }),
      transformResponse: unwrapData<{ id: string }>,
      invalidatesTags: (_result, _error, id) => [
        { type: "Application", id },
        { type: "Application", id: "LIST" },
        { type: "Interview", id: "LIST" },
        "Analytics",
      ],
    }),
  }),
});

export const {
  useGetApplicationsQuery,
  useGetApplicationByIdQuery,
  useCreateApplicationMutation,
  useUpdateApplicationMutation,
  useUpdateApplicationStatusMutation,
  useDeleteApplicationMutation,
} = applicationApi;
