import fs from "fs";
import path from "path";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../src/app";

describe("Swagger / OpenAPI documentation endpoints", () => {
  const app = createApp({ enableSwagger: true });
  const disabledApp = createApp({ enableSwagger: false });

  it("serves OpenAPI 3.0.3 JSON spec with required metadata and endpoints", async () => {
    const res = await request(app).get("/api/docs.json");
    expect(res.status).toBe(200);
    expect(res.body.openapi).toBe("3.0.3");
    expect(res.body.info.title).toBe("CareerForge CRM API");
    expect(res.body.info.version).toBe("0.2.0");
    expect(res.body.info.description).toContain("Phase 6");

    const paths = Object.keys(res.body.paths);
    for (const expectedPath of [
      "/health",
      "/auth/register",
      "/auth/login",
      "/auth/refresh",
      "/auth/logout",
      "/auth/logout-all",
      "/auth/me",
      "/auth/change-password",
      "/auth/sessions",
      "/auth/sessions/{id}",
      "/cv-templates",
      "/users/me",
      "/cvs",
      "/skills",
      "/education",
      "/experiences",
      "/companies",
      "/job-applications",
      "/saved-jobs",
      "/saved-jobs/{id}",
      "/interviews",
      "/career/goals",
      "/career/progress",
      "/analytics/overview",
    ]) {
      expect(paths).toContain(expectedPath);
    }

    expect(res.body.components.securitySchemes.refreshCookie).toBeDefined();
    const serialized = JSON.stringify(res.body);
    expect(serialized).not.toContain("DATABASE_URL");
    expect(serialized).not.toContain("JWT_ACCESS_SECRET");
    expect(serialized).not.toContain("JWT_REFRESH_SECRET");
    expect(serialized).not.toContain("passwordHash");
  });

  it("serves Swagger UI HTML on /api/docs/", async () => {
    const res = await request(app).get("/api/docs/");
    expect(res.status).toBe(200);
    expect(res.headers["content-type"]).toContain("text/html");
    expect(res.text).toContain("CareerForge CRM API Docs");
  });

  it("hides /api/docs and /api/docs.json when disabled", async () => {
    const jsonRes = await request(disabledApp).get("/api/docs.json");
    const uiRes = await request(disabledApp).get("/api/docs/");
    expect(jsonRes.status).toBe(404);
    expect(uiRes.status).toBe(404);
  });
});

describe("Production authentication boundary safety", () => {
  it("verifies server.ts injects real createAuthContextMiddleware() from ./modules/auth", () => {
    const serverSource = fs.readFileSync(
      path.resolve(__dirname, "../src/server.ts"),
      "utf-8"
    );
    expect(serverSource).toContain("createAuthContextMiddleware()");
    expect(serverSource).toContain('from "./modules/auth"');
    expect(serverSource).not.toContain("test-auth");
    expect(serverSource).not.toContain("mock");
  });
});
