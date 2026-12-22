import { afterEach, describe, expect, it, vi } from "vitest";
import { normalizeApiError } from "@/lib/api-error";
import { clearAccessToken, getAccessToken, setAccessToken } from "@/lib/auth-token";
import { makeStore } from "@/store";
import { authApi } from "@/store/api/authApi";
import { baseApi, buildQueryParams, CSRF_HEADER_NAME, CSRF_HEADER_VALUE } from "@/store/api/baseApi";
import { cvApi } from "@/store/api/cvApi";
import { setAuthenticatedUser, type AuthUser } from "@/store/slices/authSlice";

const MOCK_USER: AuthUser = {
  id: "11111111-1111-4111-8111-111111111111",
  name: "Ada Lovelace",
  email: "ada@example.com",
  role: "USER",
  isActive: true,
  emailVerifiedAt: null,
  createdAt: "2026-12-22T00:00:00.000Z",
  updatedAt: "2026-12-22T00:00:00.000Z",
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function getHeader(req: Request, name: string): string | null {
  return req.headers.get(name);
}

describe("normalizeApiError & query param helper", () => {
  it("normalizes HTTP 400, 401, 403, 404, 409, 422, 429, 500, and network errors safely", () => {
    const validationErr = normalizeApiError({
      status: 400,
      data: {
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Invalid request payload",
          details: { email: ["Email must be valid"] },
        },
      },
    });
    expect(validationErr.status).toBe(400);
    expect(validationErr.code).toBe("VALIDATION_ERROR");
    expect(validationErr.fieldErrors?.email).toEqual(["Email must be valid"]);
    expect(validationErr.retryable).toBe(false);

    const serverErr = normalizeApiError({
      status: 500,
      data: {
        success: false,
        error: { code: "INTERNAL_SERVER_ERROR", message: "Sensitive DB stack trace" },
      },
    });
    expect(serverErr.message).toBe("Something went wrong on the server. Please try again later.");
    expect(serverErr.message).not.toContain("stack");

    expect(normalizeApiError({ status: 401, data: null }).code).toBe("HTTP_401");
    expect(normalizeApiError({ status: 403, data: null }).code).toBe("HTTP_403");
    expect(normalizeApiError({ status: 404, data: null }).code).toBe("HTTP_404");
    expect(normalizeApiError({ status: 409, data: null }).code).toBe("HTTP_409");
    expect(normalizeApiError({ status: 422, data: null }).code).toBe("HTTP_422");
    expect(normalizeApiError({ status: 429, data: null }).retryable).toBe(true);
    expect(normalizeApiError({ status: "FETCH_ERROR", error: "Failed" }).retryable).toBe(true);
    expect(normalizeApiError({ status: "TIMEOUT_ERROR", error: "Timeout" }).retryable).toBe(true);
  });

  it("strips empty/undefined/null values from query parameters", () => {
    expect(
      buildQueryParams({
        page: 1,
        limit: 20,
        search: "",
        status: undefined,
        companyId: null,
        upcoming: true,
      })
    ).toEqual({
      page: 1,
      limit: 20,
      upcoming: true,
    });
    expect(buildQueryParams({ search: "", status: undefined })).toBeUndefined();
  });
});

describe("RTK Query baseApi credentials, headers, and single-flight refresh mutex", () => {
  afterEach(() => {
    clearAccessToken();
    vi.unstubAllGlobals();
  });

  it("includes credentials and attaches in-memory Bearer token to protected requests", async () => {
    setAccessToken("access-jwt-abc");
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const req = input as Request;
      expect(req.credentials).toBe("include");
      expect(getHeader(req, "authorization")).toBe("Bearer access-jwt-abc");
      expect(getHeader(req, "accept")).toBe("application/json");
      return jsonResponse({ success: true, message: "ok", data: MOCK_USER, meta: null });
    });
    vi.stubGlobal("fetch", fetchMock);

    const testStore = makeStore();
    const result = await testStore.dispatch(authApi.endpoints.getCurrentUser.initiate());
    expect(result.data?.email).toBe("ada@example.com");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("coalesces concurrent 401 responses into a single /auth/refresh call with CSRF header and retries once", async () => {
    setAccessToken("expired-access-token");
    let refreshCalls = 0;
    const seenUrls: string[] = [];

    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const req = input as Request;
      seenUrls.push(req.url);

      if (req.url.endsWith("/auth/refresh")) {
        refreshCalls += 1;
        expect(req.method).toBe("POST");
        expect(req.credentials).toBe("include");
        expect(getHeader(req, CSRF_HEADER_NAME)).toBe(CSRF_HEADER_VALUE);
        await new Promise((resolve) => setTimeout(resolve, 20));
        return jsonResponse({
          success: true,
          message: "Token refreshed",
          data: {
            accessToken: "fresh-access-token",
            tokenType: "Bearer",
            expiresIn: "15m",
          },
          meta: null,
        });
      }

      const authHeader = getHeader(req, "authorization");
      if (authHeader !== "Bearer fresh-access-token") {
        return jsonResponse(
          { success: false, error: { code: "UNAUTHORIZED", message: "Token expired" } },
          401
        );
      }

      if (req.url.endsWith("/auth/me")) {
        return jsonResponse({ success: true, message: "ok", data: MOCK_USER, meta: null });
      }

      return jsonResponse({
        success: true,
        message: "ok",
        data: [],
        meta: {
          page: 1,
          limit: 20,
          total: 0,
          totalPages: 0,
          hasNextPage: false,
          hasPreviousPage: false,
        },
      });
    });
    vi.stubGlobal("fetch", fetchMock);

    const testStore = makeStore();
    const [meRes, cvsRes] = await Promise.all([
      testStore.dispatch(authApi.endpoints.getCurrentUser.initiate()),
      testStore.dispatch(cvApi.endpoints.getCvs.initiate()),
    ]);

    expect(refreshCalls).toBe(1);
    expect(getAccessToken()).toBe("fresh-access-token");
    expect(meRes.data?.id).toBe(MOCK_USER.id);
    expect(cvsRes.data?.items).toEqual([]);
    expect(seenUrls.some((url) => url.endsWith("/auth/refresh"))).toBe(true);
  });

  it("clears auth state, token, and API cache when refresh fails", async () => {
    setAccessToken("expired-token");
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const req = input as Request;
      if (req.url.endsWith("/auth/refresh")) {
        return jsonResponse(
          { success: false, error: { code: "UNAUTHORIZED", message: "Invalid refresh token" } },
          401
        );
      }
      return jsonResponse(
        { success: false, error: { code: "UNAUTHORIZED", message: "Expired" } },
        401
      );
    });
    vi.stubGlobal("fetch", fetchMock);

    const testStore = makeStore();
    testStore.dispatch(setAuthenticatedUser(MOCK_USER));

    const res = await testStore.dispatch(cvApi.endpoints.getCvs.initiate());
    expect(res.isError).toBe(true);
    expect(getAccessToken()).toBeNull();
    expect(testStore.getState().auth.status).toBe("unauthenticated");
    expect(testStore.getState().auth.user).toBeNull();
    expect(Object.keys(testStore.getState()[baseApi.reducerPath].queries)).toHaveLength(0);
  });

  it("does NOT trigger refresh loops on /auth/login 401 failures", async () => {
    const fetchMock = vi.fn(async () =>
      jsonResponse(
        { success: false, error: { code: "UNAUTHORIZED", message: "Invalid credentials" } },
        401
      )
    );
    vi.stubGlobal("fetch", fetchMock);

    const testStore = makeStore();
    const res = await testStore.dispatch(
      authApi.endpoints.login.initiate({ email: "ada@example.com", password: "wrong" })
    );

    expect("error" in res).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(testStore.getState().auth.status).toBe("unauthenticated");
  });
});
