import {
  createApi,
  fetchBaseQuery,
  type BaseQueryFn,
  type FetchArgs,
  type FetchBaseQueryError,
} from "@reduxjs/toolkit/query/react";
import { normalizeApiError } from "@/lib/api-error";
import { clearAccessToken, getAccessToken, setAccessToken } from "@/lib/auth-token";
import { publicEnv } from "@/lib/env";
import type { ApiSuccessResponse, NormalizedApiError, PaginatedResult } from "@/types/api";
import { clearAuth } from "../slices/authSlice";

export const CSRF_HEADER_NAME = "X-Requested-With";
export const CSRF_HEADER_VALUE = "XMLHttpRequest";

const AUTH_REFRESH_ENDPOINT = "/auth/refresh";
const NO_REFRESH_PATHS = new Set([
  "/auth/register",
  "/auth/login",
  "/auth/refresh",
  "/auth/logout",
]);

interface RefreshResponseData {
  accessToken: string;
  tokenType: "Bearer";
  expiresIn: string;
}

export const API_TAG_TYPES = [
  "Auth",
  "User",
  "Profile",
  "Session",
  "CV",
  "CVSection",
  "CVTemplate",
  "CareerGoal",
  "CareerMilestone",
  "Application",
  "Company",
  "Interview",
  "Analytics",
] as const;

export type ApiTagType = (typeof API_TAG_TYPES)[number];

/**
 * Strips undefined/null/empty query values so backend Zod validators receive clean params.
 */
export function buildQueryParams<T extends object>(
  params?: T
): Record<string, string | number | boolean> | undefined {
  if (!params) {
    return undefined;
  }
  const clean: Record<string, string | number | boolean> = {};
  for (const [key, value] of Object.entries(params as Record<string, unknown>)) {
    if (value === undefined || value === null || value === "") {
      continue;
    }
    if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
      clean[key] = value;
    }
  }
  return Object.keys(clean).length > 0 ? clean : undefined;
}

export function unwrapData<T>(response: ApiSuccessResponse<T>): T {
  return response.data;
}

export function unwrapPaginated<T>(response: ApiSuccessResponse<T[]>): PaginatedResult<T> {
  return {
    items: response.data,
    meta: response.meta,
  };
}

function getRequestPath(args: string | FetchArgs): string {
  const rawUrl = typeof args === "string" ? args : args.url;
  const withoutQuery = rawUrl.split("?")[0] ?? rawUrl;
  return withoutQuery.startsWith("/") ? withoutQuery : `/${withoutQuery}`;
}

function extractRefreshedAccessToken(data: unknown): string | null {
  if (typeof data !== "object" || data === null) {
    return null;
  }
  const envelope = data as Partial<ApiSuccessResponse<RefreshResponseData>>;
  if (
    envelope.success === true &&
    envelope.data &&
    typeof envelope.data.accessToken === "string" &&
    envelope.data.accessToken.trim().length > 0
  ) {
    return envelope.data.accessToken;
  }
  return null;
}

const rawBaseQuery = fetchBaseQuery({
  baseUrl: publicEnv.apiUrl,
  credentials: "include",
  timeout: 15_000,
  prepareHeaders: (headers) => {
    headers.set("Accept", "application/json");
    const token = getAccessToken();
    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    }
    return headers;
  },
});

/**
 * Single-flight lock preventing concurrent 401 responses from firing duplicate
 * refresh token rotations (which would trigger backend reuse detection).
 */
let refreshInFlight: Promise<boolean> | null = null;

function clearSessionState(dispatch: (action: unknown) => unknown): void {
  clearAccessToken();
  dispatch(clearAuth());
  dispatch(baseApi.util.resetApiState());
}

function createNormalizedErrorResult(error: FetchBaseQueryError | unknown): {
  error: NormalizedApiError;
} {
  return { error: normalizeApiError(error) };
}

export const baseQueryWithReauth: BaseQueryFn<
  string | FetchArgs,
  unknown,
  NormalizedApiError
> = async (args, api, extraOptions) => {
  const initialResult = await rawBaseQuery(args, api, extraOptions);

  if (!initialResult.error) {
    return initialResult;
  }

  const requestPath = getRequestPath(args);
  const shouldAttemptRefresh =
    initialResult.error.status === 401 && !NO_REFRESH_PATHS.has(requestPath);

  if (!shouldAttemptRefresh) {
    return createNormalizedErrorResult(initialResult.error);
  }

  if (!refreshInFlight) {
    refreshInFlight = (async () => {
      try {
        const refreshResult = await rawBaseQuery(
          {
            url: AUTH_REFRESH_ENDPOINT,
            method: "POST",
            headers: {
              [CSRF_HEADER_NAME]: CSRF_HEADER_VALUE,
            },
          },
          api,
          extraOptions
        );

        if (refreshResult.error) {
          clearSessionState(api.dispatch);
          return false;
        }

        const nextAccessToken = extractRefreshedAccessToken(refreshResult.data);
        if (!nextAccessToken) {
          clearSessionState(api.dispatch);
          return false;
        }

        setAccessToken(nextAccessToken);
        return true;
      } catch {
        clearSessionState(api.dispatch);
        return false;
      } finally {
        refreshInFlight = null;
      }
    })();
  }

  const refreshed = await refreshInFlight;
  if (!refreshed) {
    return createNormalizedErrorResult(initialResult.error);
  }

  // Retry original request exactly once using the newly refreshed in-memory token.
  const retryResult = await rawBaseQuery(args, api, extraOptions);
  if (retryResult.error) {
    if (retryResult.error.status === 401) {
      clearSessionState(api.dispatch);
    }
    return createNormalizedErrorResult(retryResult.error);
  }

  return retryResult;
};

export const baseApi = createApi({
  reducerPath: "careerForgeApi",
  baseQuery: baseQueryWithReauth,
  tagTypes: API_TAG_TYPES,
  refetchOnFocus: false,
  refetchOnReconnect: true,
  endpoints: () => ({}),
});
