import type {
  ApiSuccessResponse,
  CVSectionType,
  CVStatus,
  PaginatedResult,
  PaginationQuery,
} from "@/types/api";
import { baseApi, buildQueryParams, unwrapData, unwrapPaginated } from "./baseApi";

export interface CVSectionDTO {
  id: string;
  cvId: string;
  type: CVSectionType;
  title: string;
  content: Record<string, unknown>;
  displayOrder: number;
  isVisible: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CVDTO {
  id: string;
  userId: string;
  templateId: string;
  title: string;
  slug: string;
  summary: string | null;
  themeSettings: Record<string, unknown> | null;
  isDefault: boolean;
  status: CVStatus;
  version: number;
  createdAt: string;
  updatedAt: string;
  sections?: CVSectionDTO[];
}

export interface CVTemplateDTO {
  id: string;
  key: string;
  name: string;
  description: string | null;
  category: string;
  previewImageUrl: string | null;
  layoutConfig: Record<string, unknown>;
  isSystem: boolean;
  isActive: boolean;
  displayOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface ListCVsParams extends PaginationQuery {
  status?: CVStatus;
  search?: string;
}

export interface ListTemplatesParams extends PaginationQuery {
  category?: string;
  search?: string;
}

export interface CreateCVRequest {
  templateId: string;
  title: string;
  slug?: string;
  summary?: string | null;
  themeSettings?: Record<string, unknown> | null;
  isDefault?: boolean;
  status?: CVStatus;
}

export interface UpdateCVRequest {
  id: string;
  body: {
    templateId?: string;
    title?: string;
    slug?: string;
    summary?: string | null;
    themeSettings?: Record<string, unknown> | null;
    isDefault?: boolean;
    status?: CVStatus;
  };
}

export interface ChangeCVTemplateRequest {
  id: string;
  templateId: string;
}

export interface CreateCVSectionRequest {
  cvId: string;
  body: {
    type: CVSectionType;
    title: string;
    content: Record<string, unknown>;
    displayOrder?: number;
    isVisible?: boolean;
  };
}

export interface UpdateCVSectionRequest {
  cvId: string;
  sectionId: string;
  body: {
    title?: string;
    content?: Record<string, unknown>;
    displayOrder?: number;
    isVisible?: boolean;
  };
}

export interface DeleteCVSectionRequest {
  cvId: string;
  sectionId: string;
}

export interface ReorderCVSectionsRequest {
  cvId: string;
  items: Array<{ id: string; displayOrder: number }>;
}

/**
 * Integrates verified backend /cvs and /cv-templates endpoints.
 * Note: The backend returns CV sections nested inside `GET /cvs/:id` (no standalone GET /cvs/:id/sections route).
 */
export const cvApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getCvs: builder.query<PaginatedResult<CVDTO>, ListCVsParams | void>({
      query: (params) => ({
        url: "/cvs",
        params: buildQueryParams(params ?? undefined),
      }),
      transformResponse: (response: ApiSuccessResponse<CVDTO[]>) => unwrapPaginated(response),
      providesTags: (result) =>
        result
          ? [
              ...result.items.map((cv) => ({ type: "CV" as const, id: cv.id })),
              { type: "CV", id: "LIST" },
            ]
          : [{ type: "CV", id: "LIST" }],
    }),

    getCvById: builder.query<CVDTO, string>({
      query: (id) => `/cvs/${id}`,
      transformResponse: unwrapData<CVDTO>,
      providesTags: (result, _error, id) => {
        const sectionTags =
          result?.sections?.map((section) => ({
            type: "CVSection" as const,
            id: section.id,
          })) ?? [];
        return [{ type: "CV", id }, ...sectionTags];
      },
    }),

    createCv: builder.mutation<CVDTO, CreateCVRequest>({
      query: (body) => ({
        url: "/cvs",
        method: "POST",
        body,
      }),
      transformResponse: unwrapData<CVDTO>,
      invalidatesTags: [{ type: "CV", id: "LIST" }, "Analytics"],
    }),

    updateCv: builder.mutation<CVDTO, UpdateCVRequest>({
      query: ({ id, body }) => ({
        url: `/cvs/${id}`,
        method: "PATCH",
        body,
      }),
      transformResponse: unwrapData<CVDTO>,
      invalidatesTags: (_result, _error, { id }) => [
        { type: "CV", id },
        { type: "CV", id: "LIST" },
        "Analytics",
      ],
    }),

    deleteCv: builder.mutation<{ id: string }, string>({
      query: (id) => ({
        url: `/cvs/${id}`,
        method: "DELETE",
      }),
      transformResponse: unwrapData<{ id: string }>,
      invalidatesTags: (_result, _error, id) => [
        { type: "CV", id },
        { type: "CV", id: "LIST" },
        "Analytics",
      ],
    }),

    duplicateCv: builder.mutation<CVDTO, string>({
      query: (id) => ({
        url: `/cvs/${id}/duplicate`,
        method: "POST",
      }),
      transformResponse: unwrapData<CVDTO>,
      invalidatesTags: [{ type: "CV", id: "LIST" }, "Analytics"],
    }),

    changeCvTemplate: builder.mutation<CVDTO, ChangeCVTemplateRequest>({
      query: ({ id, templateId }) => ({
        url: `/cvs/${id}/template`,
        method: "PATCH",
        body: { templateId },
      }),
      transformResponse: unwrapData<CVDTO>,
      invalidatesTags: (_result, _error, { id }) => [
        { type: "CV", id },
        { type: "CV", id: "LIST" },
      ],
    }),

    addCvSection: builder.mutation<CVSectionDTO, CreateCVSectionRequest>({
      query: ({ cvId, body }) => ({
        url: `/cvs/${cvId}/sections`,
        method: "POST",
        body,
      }),
      transformResponse: unwrapData<CVSectionDTO>,
      invalidatesTags: (result, _error, { cvId }) => [
        { type: "CV", id: cvId },
        ...(result ? [{ type: "CVSection" as const, id: result.id }] : []),
      ],
    }),

    updateCvSection: builder.mutation<CVSectionDTO, UpdateCVSectionRequest>({
      query: ({ cvId, sectionId, body }) => ({
        url: `/cvs/${cvId}/sections/${sectionId}`,
        method: "PATCH",
        body,
      }),
      transformResponse: unwrapData<CVSectionDTO>,
      invalidatesTags: (_result, _error, { cvId, sectionId }) => [
        { type: "CV", id: cvId },
        { type: "CVSection", id: sectionId },
      ],
    }),

    deleteCvSection: builder.mutation<{ id: string }, DeleteCVSectionRequest>({
      query: ({ cvId, sectionId }) => ({
        url: `/cvs/${cvId}/sections/${sectionId}`,
        method: "DELETE",
      }),
      transformResponse: unwrapData<{ id: string }>,
      invalidatesTags: (_result, _error, { cvId, sectionId }) => [
        { type: "CV", id: cvId },
        { type: "CVSection", id: sectionId },
      ],
    }),

    reorderCvSections: builder.mutation<CVSectionDTO[], ReorderCVSectionsRequest>({
      query: ({ cvId, items }) => ({
        url: `/cvs/${cvId}/sections/reorder`,
        method: "PATCH",
        body: { items },
      }),
      transformResponse: unwrapData<CVSectionDTO[]>,
      async onQueryStarted({ cvId, items }, { dispatch, queryFulfilled }) {
        const orderMap = new Map(items.map((item) => [item.id, item.displayOrder]));
        const patchResult = dispatch(
          cvApi.util.updateQueryData("getCvById", cvId, (draft) => {
            if (!draft.sections) {
              return;
            }
            draft.sections.forEach((section) => {
              const nextOrder = orderMap.get(section.id);
              if (nextOrder !== undefined) {
                section.displayOrder = nextOrder;
              }
            });
            draft.sections.sort((a, b) => a.displayOrder - b.displayOrder);
          })
        );
        try {
          await queryFulfilled;
        } catch {
          patchResult.undo();
        }
      },
      invalidatesTags: (_result, _error, { cvId }) => [{ type: "CV", id: cvId }],
    }),

    getCvTemplates: builder.query<PaginatedResult<CVTemplateDTO>, ListTemplatesParams | void>({
      query: (params) => ({
        url: "/cv-templates",
        params: buildQueryParams(params ?? undefined),
      }),
      transformResponse: (response: ApiSuccessResponse<CVTemplateDTO[]>) =>
        unwrapPaginated(response),
      providesTags: (result) =>
        result
          ? [
              ...result.items.map((tpl) => ({ type: "CVTemplate" as const, id: tpl.id })),
              { type: "CVTemplate", id: "LIST" },
            ]
          : [{ type: "CVTemplate", id: "LIST" }],
    }),

    getCvTemplateCategories: builder.query<string[], void>({
      query: () => "/cv-templates/categories",
      transformResponse: unwrapData<string[]>,
      providesTags: [{ type: "CVTemplate", id: "CATEGORIES" }],
    }),

    getCvTemplateByIdOrKey: builder.query<CVTemplateDTO, string>({
      query: (idOrKey) => `/cv-templates/${encodeURIComponent(idOrKey)}`,
      transformResponse: unwrapData<CVTemplateDTO>,
      providesTags: (result, _error, idOrKey) => [
        { type: "CVTemplate", id: result?.id ?? idOrKey },
      ],
    }),
  }),
});

export const {
  useGetCvsQuery,
  useGetCvByIdQuery,
  useCreateCvMutation,
  useUpdateCvMutation,
  useDeleteCvMutation,
  useDuplicateCvMutation,
  useChangeCvTemplateMutation,
  useAddCvSectionMutation,
  useUpdateCvSectionMutation,
  useDeleteCvSectionMutation,
  useReorderCvSectionsMutation,
  useGetCvTemplatesQuery,
  useGetCvTemplateCategoriesQuery,
  useGetCvTemplateByIdOrKeyQuery,
} = cvApi;
