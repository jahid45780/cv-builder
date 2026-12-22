import { clearAccessToken, setAccessToken } from "@/lib/auth-token";
import type { ApiSuccessResponse } from "@/types/api";
import { clearAuth, setAuthenticatedUser, type AuthUser } from "../slices/authSlice";
import { baseApi, CSRF_HEADER_NAME, CSRF_HEADER_VALUE, unwrapData } from "./baseApi";

export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}

interface RawLoginResponseData {
  accessToken: string;
  tokenType: "Bearer";
  expiresIn: string;
  user: AuthUser;
}

interface RawRefreshResponseData {
  accessToken: string;
  tokenType: "Bearer";
  expiresIn: string;
}

/**
 * Token-free login result stored in RTK Query mutation state.
 * The raw access token is placed strictly in module memory via `setAccessToken`.
 */
export interface LoginSessionResult {
  tokenType: "Bearer";
  expiresIn: string;
  user: AuthUser;
}

export interface RefreshSessionResult {
  tokenType: "Bearer";
  expiresIn: string;
}

export interface SessionDTO {
  id: string;
  familyId: string;
  userAgent: string | null;
  ipAddress: string | null;
  expiresAt: string;
  createdAt: string;
  updatedAt: string;
  isCurrent: boolean;
}

export interface UserProfileDTO {
  id: string;
  userId: string;
  headline: string | null;
  summary: string | null;
  phone: string | null;
  location: string | null;
  website: string | null;
  linkedIn: string | null;
  github: string | null;
  profileImage: string | null;
  socialLinks: Record<string, string> | null;
  createdAt: string;
  updatedAt: string;
}

export interface UpdateUserAccountRequest {
  name: string;
}

export interface UpsertUserProfileRequest {
  headline?: string | null;
  summary?: string | null;
  phone?: string | null;
  location?: string | null;
  website?: string | null;
  linkedIn?: string | null;
  github?: string | null;
  profileImage?: string | null;
  socialLinks?: Record<string, string> | null;
}

export const authApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    register: builder.mutation<AuthUser, RegisterRequest>({
      query: (body) => ({
        url: "/auth/register",
        method: "POST",
        body,
      }),
      transformResponse: (response: ApiSuccessResponse<{ user: AuthUser }>) => response.data.user,
    }),

    login: builder.mutation<LoginSessionResult, LoginRequest>({
      query: (body) => ({
        url: "/auth/login",
        method: "POST",
        body,
      }),
      transformResponse: (response: ApiSuccessResponse<RawLoginResponseData>) => {
        setAccessToken(response.data.accessToken);
        return {
          tokenType: response.data.tokenType,
          expiresIn: response.data.expiresIn,
          user: response.data.user,
        };
      },
      invalidatesTags: ["Auth", "User", "Profile", "Session"],
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          dispatch(setAuthenticatedUser(data.user));
        } catch {
          clearAccessToken();
          dispatch(clearAuth());
        }
      },
    }),

    refreshSession: builder.mutation<RefreshSessionResult, void>({
      query: () => ({
        url: "/auth/refresh",
        method: "POST",
        headers: {
          [CSRF_HEADER_NAME]: CSRF_HEADER_VALUE,
        },
      }),
      transformResponse: (response: ApiSuccessResponse<RawRefreshResponseData>) => {
        setAccessToken(response.data.accessToken);
        return {
          tokenType: response.data.tokenType,
          expiresIn: response.data.expiresIn,
        };
      },
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          await queryFulfilled;
        } catch {
          clearAccessToken();
          dispatch(clearAuth());
          dispatch(baseApi.util.resetApiState());
        }
      },
    }),

    logout: builder.mutation<{ loggedOut: boolean }, void>({
      query: () => ({
        url: "/auth/logout",
        method: "POST",
        headers: {
          [CSRF_HEADER_NAME]: CSRF_HEADER_VALUE,
        },
      }),
      transformResponse: unwrapData<{ loggedOut: boolean }>,
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          await queryFulfilled;
        } finally {
          clearAccessToken();
          dispatch(clearAuth());
          dispatch(baseApi.util.resetApiState());
        }
      },
    }),

    logoutAll: builder.mutation<{ loggedOutAll: boolean }, void>({
      query: () => ({
        url: "/auth/logout-all",
        method: "POST",
      }),
      transformResponse: unwrapData<{ loggedOutAll: boolean }>,
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          await queryFulfilled;
        } finally {
          clearAccessToken();
          dispatch(clearAuth());
          dispatch(baseApi.util.resetApiState());
        }
      },
    }),

    getCurrentUser: builder.query<AuthUser, void>({
      query: () => "/auth/me",
      transformResponse: unwrapData<AuthUser>,
      providesTags: ["Auth"],
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          dispatch(setAuthenticatedUser(data));
        } catch {
          dispatch(clearAuth());
        }
      },
    }),

    changePassword: builder.mutation<{ passwordChanged: boolean }, ChangePasswordRequest>({
      query: (body) => ({
        url: "/auth/change-password",
        method: "PATCH",
        body,
      }),
      transformResponse: unwrapData<{ passwordChanged: boolean }>,
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          await queryFulfilled;
          clearAccessToken();
          dispatch(clearAuth());
          dispatch(baseApi.util.resetApiState());
        } catch {
          // Keep current session active when password change fails validation or auth check.
        }
      },
    }),

    getSessions: builder.query<SessionDTO[], void>({
      query: () => "/auth/sessions",
      transformResponse: unwrapData<SessionDTO[]>,
      providesTags: (result) =>
        result
          ? [
              ...result.map((session) => ({ type: "Session" as const, id: session.id })),
              { type: "Session", id: "LIST" },
            ]
          : [{ type: "Session", id: "LIST" }],
    }),

    revokeSession: builder.mutation<{ id: string }, string>({
      query: (id) => ({
        url: `/auth/sessions/${id}`,
        method: "DELETE",
      }),
      transformResponse: unwrapData<{ id: string }>,
      invalidatesTags: (_result, _error, id) => [
        { type: "Session", id },
        { type: "Session", id: "LIST" },
      ],
    }),

    getUserAccount: builder.query<AuthUser, void>({
      query: () => "/users/me",
      transformResponse: unwrapData<AuthUser>,
      providesTags: ["User"],
    }),

    updateUserAccount: builder.mutation<AuthUser, UpdateUserAccountRequest>({
      query: (body) => ({
        url: "/users/me",
        method: "PATCH",
        body,
      }),
      transformResponse: unwrapData<AuthUser>,
      invalidatesTags: ["Auth", "User"],
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          dispatch(setAuthenticatedUser(data));
        } catch {
          // Leave existing auth state intact on failure.
        }
      },
    }),

    getUserProfile: builder.query<UserProfileDTO | null, void>({
      query: () => "/users/profile",
      transformResponse: unwrapData<UserProfileDTO | null>,
      providesTags: ["Profile"],
    }),

    upsertUserProfile: builder.mutation<UserProfileDTO, UpsertUserProfileRequest>({
      query: (body) => ({
        url: "/users/profile",
        method: "PUT",
        body,
      }),
      transformResponse: unwrapData<UserProfileDTO>,
      invalidatesTags: ["Profile"],
    }),
  }),
});

export const {
  useRegisterMutation,
  useLoginMutation,
  useRefreshSessionMutation,
  useLogoutMutation,
  useLogoutAllMutation,
  useGetCurrentUserQuery,
  useLazyGetCurrentUserQuery,
  useChangePasswordMutation,
  useGetSessionsQuery,
  useRevokeSessionMutation,
  useGetUserAccountQuery,
  useUpdateUserAccountMutation,
  useGetUserProfileQuery,
  useUpsertUserProfileMutation,
} = authApi;
