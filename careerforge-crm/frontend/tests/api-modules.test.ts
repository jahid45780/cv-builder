import { afterEach, describe, expect, it, vi } from "vitest";
import { clearAccessToken, getAccessToken } from "@/lib/auth-token";
import { makeStore } from "@/store";
import { analyticsApi } from "@/store/api/analyticsApi";
import { applicationApi } from "@/store/api/applicationApi";
import { authApi } from "@/store/api/authApi";
import { baseApi, CSRF_HEADER_NAME, CSRF_HEADER_VALUE } from "@/store/api/baseApi";
import { careerApi } from "@/store/api/careerApi";
import { companyApi } from "@/store/api/companyApi";
import { cvApi } from "@/store/api/cvApi";
import { interviewApi } from "@/store/api/interviewApi";
import type { AuthUser } from "@/store/slices/authSlice";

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

const PAGINATED_META = {
  page: 1,
  limit: 20,
  total: 1,
  totalPages: 1,
  hasNextPage: false,
  hasPreviousPage: false,
};

function ok(data: unknown, meta: unknown = null, status = 200): Response {
  return new Response(JSON.stringify({ success: true, message: "ok", data, meta }), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("RTK Query API modules contract & cache invalidation", () => {
  afterEach(() => {
    clearAccessToken();
    vi.unstubAllGlobals();
  });

  it("authApi: strips accessToken from Redux state on login and clears state/cache on logout", async () => {
    const calls: Array<{ url: string; method: string; csrf: string | null }> = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const req = input as Request;
        calls.push({ url: req.url, method: req.method, csrf: req.headers.get(CSRF_HEADER_NAME) });
        if (req.url.endsWith("/auth/login")) {
          return ok({
            accessToken: "super-secret-jwt",
            tokenType: "Bearer",
            expiresIn: "15m",
            user: MOCK_USER,
          });
        }
        if (req.url.endsWith("/auth/logout")) {
          return ok({ loggedOut: true });
        }
        return ok(MOCK_USER);
      })
    );

    const testStore = makeStore();
    const loginResult = await testStore.dispatch(
      authApi.endpoints.login.initiate({
        email: "ada@example.com",
        password: "Str0ng!Password#2026",
      })
    );

    expect("data" in loginResult && loginResult.data?.user.email).toBe("ada@example.com");
    expect(getAccessToken()).toBe("super-secret-jwt");
    expect(testStore.getState().auth.status).toBe("authenticated");
    // Access token MUST NOT appear anywhere inside Redux state / DevTools snapshot
    expect(JSON.stringify(testStore.getState())).not.toContain("super-secret-jwt");

    await testStore.dispatch(authApi.endpoints.logout.initiate());
    expect(getAccessToken()).toBeNull();
    expect(testStore.getState().auth.status).toBe("unauthenticated");
    expect(testStore.getState().auth.user).toBeNull();
    expect(Object.keys(testStore.getState()[baseApi.reducerPath].queries)).toHaveLength(0);

    const logoutCall = calls.find((c) => c.url.endsWith("/auth/logout"));
    expect(logoutCall?.method).toBe("POST");
    expect(logoutCall?.csrf).toBe(CSRF_HEADER_VALUE);
  });

  it("cvApi: maps verified CV, template, and section endpoints including optimistic reorder rollback", async () => {
    const cvId = "22222222-2222-4222-8222-222222222222";
    const secA = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
    const secB = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
    const seen: Array<{ url: string; method: string }> = [];

    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const req = input as Request;
        seen.push({ url: req.url, method: req.method });

        if (req.url.endsWith(`/cvs/${cvId}/sections/reorder`)) {
          return new Response(
            JSON.stringify({
              success: false,
              error: { code: "CONFLICT", message: "Reorder conflict" },
            }),
            { status: 409, headers: { "Content-Type": "application/json" } }
          );
        }
        if (req.url.endsWith(`/cvs/${cvId}`) && req.method === "GET") {
          return ok({
            id: cvId,
            userId: MOCK_USER.id,
            templateId: "tpl-1",
            title: "Staff Engineer CV",
            slug: "staff-engineer-cv",
            summary: null,
            themeSettings: null,
            isDefault: true,
            status: "DRAFT",
            version: 1,
            createdAt: "2026-12-22T00:00:00.000Z",
            updatedAt: "2026-12-22T00:00:00.000Z",
            sections: [
              {
                id: secA,
                cvId,
                type: "SUMMARY",
                title: "Summary",
                content: {},
                displayOrder: 0,
                isVisible: true,
                createdAt: "2026-12-22T00:00:00.000Z",
                updatedAt: "2026-12-22T00:00:00.000Z",
              },
              {
                id: secB,
                cvId,
                type: "EXPERIENCE",
                title: "Experience",
                content: {},
                displayOrder: 1,
                isVisible: true,
                createdAt: "2026-12-22T00:00:00.000Z",
                updatedAt: "2026-12-22T00:00:00.000Z",
              },
            ],
          });
        }
        if (req.url.includes("/cv-templates")) {
          return ok([], PAGINATED_META);
        }
        return ok({ id: cvId });
      })
    );

    const testStore = makeStore();
    await testStore.dispatch(cvApi.endpoints.getCvById.initiate(cvId));
    await testStore.dispatch(cvApi.endpoints.getCvTemplates.initiate({ category: "modern" }));

    const reorderRes = await testStore.dispatch(
      cvApi.endpoints.reorderCvSections.initiate({
        cvId,
        items: [
          { id: secA, displayOrder: 1 },
          { id: secB, displayOrder: 0 },
        ],
      })
    );
    expect("error" in reorderRes).toBe(true);

    // Rolled back order after 409 error
    const cachedCv = cvApi.endpoints.getCvById.select(cvId)(testStore.getState());
    expect(cachedCv.data?.sections?.[0]?.id).toBe(secA);
    expect(seen.some((c) => c.url.includes("/cv-templates?category=modern"))).toBe(true);
    expect(
      seen.some((c) => c.url.endsWith(`/cvs/${cvId}/sections/reorder`) && c.method === "PATCH")
    ).toBe(true);
  });

  it("careerApi, applicationApi, companyApi, interviewApi, and analyticsApi call exact verified routes", async () => {
    const calls: Array<{ url: string; method: string }> = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const req = input as Request;
        calls.push({ url: req.url, method: req.method });
        if (
          req.url.includes("/career/goals") &&
          req.method === "GET" &&
          !req.url.includes("/milestones")
        ) {
          return ok([], PAGINATED_META);
        }
        if (req.url.includes("/job-applications") && req.method === "GET") {
          return ok([], PAGINATED_META);
        }
        if (req.url.includes("/companies") && req.method === "GET") {
          return ok([], PAGINATED_META);
        }
        if (req.url.includes("/interviews") && req.method === "GET") {
          return ok([], PAGINATED_META);
        }
        return ok({ ok: true });
      })
    );

    const testStore = makeStore();
    await testStore.dispatch(careerApi.endpoints.getCareerGoals.initiate({ status: "IN_PROGRESS" }));
    await testStore.dispatch(careerApi.endpoints.getCareerProgress.initiate());
    await testStore.dispatch(
      applicationApi.endpoints.getApplications.initiate({
        status: "INTERVIEW",
        sortBy: "appliedAt",
        sortOrder: "desc",
      })
    );
    await testStore.dispatch(
      applicationApi.endpoints.updateApplicationStatus.initiate({
        id: "app-1",
        body: { status: "OFFER" },
      })
    );
    await testStore.dispatch(companyApi.endpoints.getCompanies.initiate({ search: "Acme" }));
    await testStore.dispatch(
      interviewApi.endpoints.getInterviews.initiate({ upcoming: true, outcome: "PENDING" })
    );
    await testStore.dispatch(
      interviewApi.endpoints.updateInterviewPrepChecklist.initiate({
        id: "int-1",
        prepChecklist: [{ label: "Review system design", completed: true }],
      })
    );
    await testStore.dispatch(analyticsApi.endpoints.getAnalyticsOverview.initiate());
    await testStore.dispatch(analyticsApi.endpoints.getApplicationAnalytics.initiate({ days: 30 }));
    await testStore.dispatch(analyticsApi.endpoints.getCvAnalytics.initiate());
    await testStore.dispatch(analyticsApi.endpoints.getInterviewAnalytics.initiate());
    await testStore.dispatch(analyticsApi.endpoints.getCareerAnalytics.initiate());

    expect(calls.some((c) => c.url.includes("/career/goals?status=IN_PROGRESS"))).toBe(true);
    expect(calls.some((c) => c.url.endsWith("/career/progress"))).toBe(true);
    expect(
      calls.some((c) =>
        c.url.includes("/job-applications?status=INTERVIEW&sortBy=appliedAt&sortOrder=desc")
      )
    ).toBe(true);
    expect(
      calls.some((c) => c.url.endsWith("/job-applications/app-1/status") && c.method === "PATCH")
    ).toBe(true);
    expect(calls.some((c) => c.url.includes("/companies?search=Acme"))).toBe(true);
    expect(calls.some((c) => c.url.includes("/interviews?upcoming=true&outcome=PENDING"))).toBe(
      true
    );
    expect(calls.some((c) => c.url.endsWith("/interviews/int-1") && c.method === "PATCH")).toBe(
      true
    );
    expect(calls.some((c) => c.url.endsWith("/analytics/overview"))).toBe(true);
    expect(calls.some((c) => c.url.includes("/analytics/applications?days=30"))).toBe(true);
    expect(calls.some((c) => c.url.endsWith("/analytics/cvs"))).toBe(true);
    expect(calls.some((c) => c.url.endsWith("/analytics/interviews"))).toBe(true);
    expect(calls.some((c) => c.url.endsWith("/analytics/career"))).toBe(true);
  });
});
