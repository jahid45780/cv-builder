import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../src/app";

const TEST_USER_ID = "11111111-1111-4111-8111-111111111111";

describe("Express API boundary & validation tests", () => {
  const unauthenticatedApp = createApp();

  const authenticatedTestApp = createApp({
    authContextMiddleware: (req, _res, next) => {
      req.authUser = { id: TEST_USER_ID, role: "USER" };
      next();
    },
  });

  it("serves GET /api/v1/health with security headers and honest database status", async () => {
    const res = await request(unauthenticatedApp).get("/api/v1/health");
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe("healthy");
    expect(res.body.data.database.status).toBe("not_configured");
    expect(res.headers["x-powered-by"]).toBeUndefined();
    expect(res.headers["x-request-id"]).toBeTruthy();
  });

  it("returns 404 for unknown API routes", async () => {
    const res = await request(unauthenticatedApp).get("/api/v1/does-not-exist");
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });

  it.each([
    "/api/v1/users/me",
    "/api/v1/users/profile",
    "/api/v1/cvs",
    "/api/v1/companies",
    "/api/v1/job-applications",
    "/api/v1/saved-jobs",
    "/api/v1/interviews",
    "/api/v1/career/goals",
    "/api/v1/career/progress",
    "/api/v1/skills",
    "/api/v1/education",
    "/api/v1/experiences",
    "/api/v1/analytics/overview",
  ])("fails closed with 401 on %s when unauthenticated (even with spoofed x-user-id)", async (path) => {
    const res = await request(unauthenticatedApp).get(path).set("x-user-id", TEST_USER_ID);
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it("returns 400 on invalid UUID path params", async () => {
    const res = await request(authenticatedTestApp).get("/api/v1/companies/not-a-uuid");
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it("returns 400 when creating a job application with invalid salary range", async () => {
    const res = await request(authenticatedTestApp)
      .post("/api/v1/job-applications")
      .send({
        companyName: "Acme Corp",
        jobTitle: "Engineer",
        salaryMin: 200000,
        salaryMax: 120000,
      });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it("returns 400 on invalid boolean query value for interviews upcoming filter", async () => {
    const res = await request(authenticatedTestApp).get("/api/v1/interviews?upcoming=maybe");
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it("returns 400 on empty update payloads", async () => {
    const res = await request(authenticatedTestApp)
      .patch(`/api/v1/companies/${TEST_USER_ID}`)
      .send({});
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it("returns 400 on malformed JSON body", async () => {
    const res = await request(authenticatedTestApp)
      .post("/api/v1/companies")
      .set("Content-Type", "application/json")
      .send("{invalid-json");
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });
});
