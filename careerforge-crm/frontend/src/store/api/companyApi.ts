import type { ApiSuccessResponse, PaginatedResult, PaginationQuery } from "@/types/api";
import { baseApi, buildQueryParams, unwrapData, unwrapPaginated } from "./baseApi";

export interface CompanyDTO {
  id: string;
  name: string;
  website: string | null;
  industry: string | null;
  location: string | null;
  contactName: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ListCompaniesParams extends PaginationQuery {
  search?: string;
  industry?: string;
}

export interface CreateCompanyRequest {
  name: string;
  website?: string | null;
  industry?: string | null;
  location?: string | null;
  contactName?: string | null;
  contactEmail?: string | null;
  contactPhone?: string | null;
  notes?: string | null;
}

export interface UpdateCompanyRequest {
  id: string;
  body: Partial<CreateCompanyRequest>;
}

export const companyApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getCompanies: builder.query<PaginatedResult<CompanyDTO>, ListCompaniesParams | void>({
      query: (params) => ({
        url: "/companies",
        params: buildQueryParams(params ?? undefined),
      }),
      transformResponse: (response: ApiSuccessResponse<CompanyDTO[]>) => unwrapPaginated(response),
      providesTags: (result) =>
        result
          ? [
              ...result.items.map((company) => ({ type: "Company" as const, id: company.id })),
              { type: "Company", id: "LIST" },
            ]
          : [{ type: "Company", id: "LIST" }],
    }),

    getCompanyById: builder.query<CompanyDTO, string>({
      query: (id) => `/companies/${id}`,
      transformResponse: unwrapData<CompanyDTO>,
      providesTags: (_result, _error, id) => [{ type: "Company", id }],
    }),

    createCompany: builder.mutation<CompanyDTO, CreateCompanyRequest>({
      query: (body) => ({
        url: "/companies",
        method: "POST",
        body,
      }),
      transformResponse: unwrapData<CompanyDTO>,
      invalidatesTags: [{ type: "Company", id: "LIST" }, "Analytics"],
    }),

    updateCompany: builder.mutation<CompanyDTO, UpdateCompanyRequest>({
      query: ({ id, body }) => ({
        url: `/companies/${id}`,
        method: "PATCH",
        body,
      }),
      transformResponse: unwrapData<CompanyDTO>,
      invalidatesTags: (_result, _error, { id }) => [
        { type: "Company", id },
        { type: "Company", id: "LIST" },
        { type: "Application", id: "LIST" },
      ],
    }),

    deleteCompany: builder.mutation<{ id: string }, string>({
      query: (id) => ({
        url: `/companies/${id}`,
        method: "DELETE",
      }),
      transformResponse: unwrapData<{ id: string }>,
      invalidatesTags: (_result, _error, id) => [
        { type: "Company", id },
        { type: "Company", id: "LIST" },
        { type: "Application", id: "LIST" },
        "Analytics",
      ],
    }),
  }),
});

export const {
  useGetCompaniesQuery,
  useGetCompanyByIdQuery,
  useCreateCompanyMutation,
  useUpdateCompanyMutation,
  useDeleteCompanyMutation,
} = companyApi;
