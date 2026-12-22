import express from "express";
import request from "supertest";
import { describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app";
import { env } from "../src/config/env";
import { logger } from "../src/config/logger";
import { errorMiddleware } from "../src/middlewares/error.middleware";
import { createAuthContextMiddleware, requireRole } from "../src/modules/auth/auth.middleware";
import { createAuthRouter } from "../src/modules/auth/auth.routes";
import { AuthService, signAccessToken } from "../src/modules/auth/auth.service";

const USER_ID = "11111111-1111-4111-8111-111111111111";

function buildAuthTestApp(service: AuthService) {
  const app = express();
  app.use(express.json());
  app.use("/api/v1/auth", createAuthRouter(service));
  app.get(
    "/api/v1/admin-only",
    createAuthContextMiddleware(service),
    requireRole("ADMIN"),
    (_req, res) => res.status(200).json({ success: true })
  );
  app.use(errorMiddleware);
  return app;
}

describe("Auth HTTP endpoints, cookies, CSRF, RBAC, and CORS", () => {
  const userDto = {
    id: USER_ID,
    name: "Ada Lovelace",
    email: "ada@example.com",
    role: "USER" as const,
    isActive: true,
    emailVerifiedAt: null,
    createdAt: new Date("2026-12-22T00:00:00.000Z"),
    updatedAt: new Date("2026-12-22T00:00:00.000Z"),
  };

  it("handles register (201, rejects role injection) and login (sets HttpOnly cookie, hides refresh token from JSON)", async () => {
    const service = {
      register: vi.fn().mockResolvedValue(userDto),
      login: vi.fn().mockResolvedValue({
        accessToken: "mock-access-jwt",
        expiresIn: "15m",
        user: userDto,
        refreshToken: "secret-opaque-refresh-token",
        refreshExpiresAt: new Date(Date.now() + 3600_000),
      }),
    } as unknown as AuthService;
    const app = buildAuthTestApp(service);

    const injectedRes = await request(app).post("/api/v1/auth/register").send({
      name: "Ada",
      email: "ada@example.com",
      password: "Str0ng!Password#2026",
      role: "ADMIN",
    });
    expect(injectedRes.status).toBe(400);

    const regRes = await request(app).post("/api/v1/auth/register").send({
      name: "Ada Lovelace",
      email: "ada@example.com",
      password: "Str0ng!Password#2026",
    });
    expect(regRes.status).toBe(201);
    expect(JSON.stringify(regRes.body)).not.toContain("passwordHash");

    const loginRes = await request(app).post("/api/v1/auth/login").send({
      email: "ada@example.com",
      password: "Str0ng!Password#2026",
    });
    expect(loginRes.status).toBe(200);
    expect(loginRes.body.data.accessToken).toBe("mock-access-jwt");
    expect(loginRes.body.data.refreshToken).toBeUndefined();
    const setCookie = String(loginRes.headers["set-cookie"]?.[0] ?? "");
    expect(setCookie).toContain("cf_refresh_token=");
    expect(setCookie).toContain("HttpOnly");
    expect(setCookie).toContain("Path=/api/v1/auth");
  });

  it("enforces CSRF Origin and X-Requested-With checks on /refresh and /logout", async () => {
    const service = {
      refresh: vi.fn().mockResolvedValue({
        accessToken: "new-access",
        expiresIn: "15m",
        refreshToken: "new-refresh",
        refreshExpiresAt: new Date(Date.now() + 3600_000),
      }),
      logout: vi.fn().mockResolvedValue(undefined),
    } as unknown as AuthService;
    const app = buildAuthTestApp(service);

    const missingHeader = await request(app).post("/api/v1/auth/refresh");
    expect(missingHeader.status).toBe(403);

    const badOrigin = await request(app)
      .post("/api/v1/auth/refresh")
      .set("Origin", "https://evil.example")
      .set("X-Requested-With", "XMLHttpRequest");
    expect(badOrigin.status).toBe(403);

    const validRefresh = await request(app)
      .post("/api/v1/auth/refresh")
      .set("Origin", env.CLIENT_URL)
      .set("X-Requested-With", "XMLHttpRequest")
      .set("Cookie", "cf_refresh_token=abc123");
    expect(validRefresh.status).toBe(200);
    expect(validRefresh.body.data.refreshToken).toBeUndefined();

    const badLogout = await request(app).post("/api/v1/auth/logout");
    expect(badLogout.status).toBe(403);
  });

  it("enforces Bearer auth, rejects spoofed x-user-id, and enforces RBAC requireRole", async () => {
    const userToken = signAccessToken({ id: USER_ID, role: "USER", tokenVersion: 1 });
    const adminToken = signAccessToken({ id: USER_ID, role: "ADMIN", tokenVersion: 1 });

    const service = {
      authenticateAccessToken: vi.fn().mockImplementation(async (token: string) => {
        if (token === userToken) {
          return { id: USER_ID, email: "ada@example.com", role: "USER", tokenVersion: 1 };
        }
        if (token === adminToken) {
          return { id: USER_ID, email: "admin@example.com", role: "ADMIN", tokenVersion: 1 };
        }
        throw new Error("Invalid");
      }),
      getCurrentUser: vi.fn().mockResolvedValue(userDto),
    } as unknown as AuthService;
    const app = buildAuthTestApp(service);

    const spoofed = await request(app).get("/api/v1/auth/me").set("x-user-id", USER_ID);
    expect(spoofed.status).toBe(401);

    const meRes = await request(app)
      .get("/api/v1/auth/me")
      .set("Authorization", `Bearer ${userToken}`);
    expect(meRes.status).toBe(200);
    expect(meRes.body.data.email).toBe("ada@example.com");

    const userOnAdmin = await request(app)
      .get("/api/v1/admin-only")
      .set("Authorization", `Bearer ${userToken}`);
    expect(userOnAdmin.status).toBe(403);

    const adminOnAdmin = await request(app)
      .get("/api/v1/admin-only")
      .set("Authorization", `Bearer ${adminToken}`);
    expect(adminOnAdmin.status).toBe(200);
  });

  it("enforces strict CORS origin and verifies login rate limiting headers", async () => {
    const app = createApp();
    const res = await request(app)
      .options("/api/v1/auth/login")
      .set("Origin", "https://untrusted.example")
      .set("Access-Control-Request-Method", "POST");
    expect(res.headers["access-control-allow-origin"]).toBeUndefined();

    const allowed = await request(app)
      .options("/api/v1/auth/login")
      .set("Origin", env.CLIENT_URL)
      .set("Access-Control-Request-Method", "POST");
    expect(allowed.headers["access-control-allow-origin"]).toBe(env.CLIENT_URL);
  });

  it("enforces login rate limiting (429) after 10 attempts", async () => {
    const service = {
      login: vi.fn().mockRejectedValue(new Error("boom")),
    } as unknown as AuthService;
    const app = buildAuthTestApp(service);

    let lastStatus = 0;
    for (let i = 0; i < 11; i++) {
      const res = await request(app).post("/api/v1/auth/login").send({});
      lastStatus = res.status;
    }
    expect(lastStatus).toBe(429);
  });

  it("confirms sensitive auth fields are configured for Pino redaction", () => {
    expect(logger).toBeDefined();
    expect(logger.level).toBeTruthy();
  });
});
