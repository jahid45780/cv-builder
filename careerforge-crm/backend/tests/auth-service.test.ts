import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { describe, expect, it, vi } from "vitest";
import { env } from "../src/config/env";
import { ConflictError, NotFoundError, UnauthorizedError } from "../src/errors";
import type { AuthRepository } from "../src/modules/auth/auth.repository";
import {
  AuthService,
  hashRefreshToken,
  signAccessToken,
  verifyAccessToken,
} from "../src/modules/auth/auth.service";
import { registerSchema } from "../src/modules/auth/auth.validation";

const USER_ID = "11111111-1111-4111-8111-111111111111";
const FAMILY_ID = "22222222-2222-4222-8222-222222222222";
const TOKEN_ID = "33333333-3333-4333-8333-333333333333";
const STRONG_PASSWORD = "Str0ng!Password#2026";
const NEW_PASSWORD = "An0ther!Password#2027";
const CLIENT_META = { userAgent: "vitest-agent", ipAddress: "127.0.0.1" };

async function makeUser(overrides: Record<string, unknown> = {}) {
  const now = new Date("2026-12-22T00:00:00.000Z");
  const passwordHash = await bcrypt.hash(STRONG_PASSWORD, 10);
  return {
    id: USER_ID,
    name: "Ada Lovelace",
    email: "ada@example.com",
    passwordHash,
    role: "USER" as const,
    isActive: true,
    emailVerifiedAt: null,
    tokenVersion: 1,
    deletedAt: null,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

function makeMockRepo(overrides: Partial<AuthRepository> = {}): AuthRepository {
  return {
    findUserByEmail: vi.fn(),
    findUserById: vi.fn(),
    createUserWithProfile: vi.fn(),
    createRefreshToken: vi.fn(),
    findRefreshTokenByHash: vi.fn(),
    rotateRefreshTokenTx: vi.fn(),
    revokeTokenByHash: vi.fn(),
    revokeTokenFamily: vi.fn(),
    revokeAllUserSessionsAndBumpTokenVersionTx: vi.fn(),
    updatePasswordAndRevokeAllSessionsTx: vi.fn(),
    listActiveSessions: vi.fn(),
    findActiveSessionByIdForUser: vi.fn(),
    revokeSessionByIdForUser: vi.fn(),
    ...overrides,
  } as unknown as AuthRepository;
}

describe("Registration validation & service", () => {
  it("normalizes email and rejects invalid email, weak password, and injected role field", () => {
    const valid = registerSchema.safeParse({
      name: "Ada Lovelace",
      email: "  ADA@EXAMPLE.COM ",
      password: STRONG_PASSWORD,
    });
    expect(valid.success).toBe(true);
    if (valid.success) {
      expect(valid.data.email).toBe("ada@example.com");
    }

    expect(
      registerSchema.safeParse({ name: "Ada", email: "not-an-email", password: STRONG_PASSWORD })
        .success
    ).toBe(false);
    expect(
      registerSchema.safeParse({ name: "Ada", email: "ada@example.com", password: "weak" }).success
    ).toBe(false);
    expect(
      registerSchema.safeParse({
        name: "Ada",
        email: "ada@example.com",
        password: STRONG_PASSWORD,
        role: "ADMIN",
      }).success
    ).toBe(false);
  });

  it("registers user with hashed password, forced USER role, and safe DTO", async () => {
    const createUserWithProfile = vi.fn().mockImplementation(async (data) =>
      makeUser({ name: data.name, email: data.email, passwordHash: data.passwordHash, role: data.role })
    );
    const repo = makeMockRepo({
      findUserByEmail: vi.fn().mockResolvedValue(null),
      createUserWithProfile,
    });
    const service = new AuthService(repo);

    const dto = await service.register({
      name: "Ada Lovelace",
      email: "ADA@Example.com",
      password: STRONG_PASSWORD,
    });

    expect(dto.role).toBe("USER");
    expect("passwordHash" in dto).toBe(false);
    expect("tokenVersion" in dto).toBe(false);
    const callArg = createUserWithProfile.mock.calls[0][0];
    expect(callArg.passwordHash).not.toBe(STRONG_PASSWORD);
    expect(await bcrypt.compare(STRONG_PASSWORD, callArg.passwordHash)).toBe(true);
  });

  it("rejects duplicate email registration with ConflictError", async () => {
    const repo = makeMockRepo({
      findUserByEmail: vi.fn().mockResolvedValue(await makeUser()),
    });
    const service = new AuthService(repo);

    await expect(
      service.register({ name: "Ada", email: "ada@example.com", password: STRONG_PASSWORD })
    ).rejects.toBeInstanceOf(ConflictError);
  });
});

describe("Login & refresh rotation", () => {
  it("logs in valid user and stores only SHA-256 hash of refresh token", async () => {
    const user = await makeUser();
    const createRefreshToken = vi.fn().mockResolvedValue({ id: TOKEN_ID });
    const repo = makeMockRepo({
      findUserByEmail: vi.fn().mockResolvedValue(user),
      createRefreshToken,
    });
    const service = new AuthService(repo);

    const result = await service.login(
      { email: "ada@example.com", password: STRONG_PASSWORD },
      CLIENT_META
    );

    const stored = createRefreshToken.mock.calls[0][0];
    expect(stored.tokenHash).toBe(hashRefreshToken(result.refreshToken));
    expect(stored.tokenHash).not.toBe(result.refreshToken);
    expect("passwordHash" in result.user).toBe(false);
  });

  it("returns generic UnauthorizedError for wrong password, unknown, or inactive account", async () => {
    const activeUser = await makeUser();
    const inactiveUser = await makeUser({ isActive: false });
    const service = new AuthService(
      makeMockRepo({
        findUserByEmail: vi
          .fn()
          .mockResolvedValueOnce(activeUser)
          .mockResolvedValueOnce(null)
          .mockResolvedValueOnce(inactiveUser),
      })
    );

    await expect(
      service.login({ email: "ada@example.com", password: "Wrong!Password1" }, CLIENT_META)
    ).rejects.toThrow("Invalid email or password");
    await expect(
      service.login({ email: "nobody@example.com", password: STRONG_PASSWORD }, CLIENT_META)
    ).rejects.toThrow("Invalid email or password");
    await expect(
      service.login({ email: "ada@example.com", password: STRONG_PASSWORD }, CLIENT_META)
    ).rejects.toThrow("Invalid email or password");
  });

  it("rotates valid refresh token and persists only hashed replacement", async () => {
    const user = await makeUser();
    const rawOld = "raw-refresh-token-value";
    const rotateTx = vi.fn().mockResolvedValue({ id: "new-token-id" });
    const repo = makeMockRepo({
      findRefreshTokenByHash: vi.fn().mockResolvedValue({
        id: TOKEN_ID,
        userId: USER_ID,
        familyId: FAMILY_ID,
        tokenHash: hashRefreshToken(rawOld),
        expiresAt: new Date(Date.now() + 60_000),
        revokedAt: null,
        user,
      }),
      rotateRefreshTokenTx: rotateTx,
    });
    const service = new AuthService(repo);

    const rotated = await service.refresh(rawOld, CLIENT_META);
    expect(rotated.refreshToken).not.toBe(rawOld);
    const txArg = rotateTx.mock.calls[0][0];
    expect(txArg.newTokenHash).toBe(hashRefreshToken(rotated.refreshToken));
    expect(txArg.familyId).toBe(FAMILY_ID);
  });

  it("detects reused or concurrent refresh token attacks and revokes token family", async () => {
    const user = await makeUser();
    const revokeFamily = vi.fn().mockResolvedValue(2);

    const reusedService = new AuthService(
      makeMockRepo({
        findRefreshTokenByHash: vi.fn().mockResolvedValue({
          id: TOKEN_ID,
          userId: USER_ID,
          familyId: FAMILY_ID,
          expiresAt: new Date(Date.now() + 60_000),
          revokedAt: new Date(),
          user,
        }),
        revokeTokenFamily: revokeFamily,
      })
    );
    await expect(reusedService.refresh("reused", CLIENT_META)).rejects.toBeInstanceOf(
      UnauthorizedError
    );
    expect(revokeFamily).toHaveBeenCalledWith(FAMILY_ID);

    revokeFamily.mockClear();
    const concurrentService = new AuthService(
      makeMockRepo({
        findRefreshTokenByHash: vi.fn().mockResolvedValue({
          id: TOKEN_ID,
          userId: USER_ID,
          familyId: FAMILY_ID,
          expiresAt: new Date(Date.now() + 60_000),
          revokedAt: null,
          user,
        }),
        rotateRefreshTokenTx: vi.fn().mockResolvedValue(null),
        revokeTokenFamily: revokeFamily,
      })
    );
    await expect(concurrentService.refresh("raced", CLIENT_META)).rejects.toBeInstanceOf(
      UnauthorizedError
    );
    expect(revokeFamily).toHaveBeenCalledWith(FAMILY_ID);
  });
});

describe("JWT verification & session security", () => {
  it("verifies valid HS256 access token and rejects invalid signature, issuer, audience, expiry, algorithm, and wrong secret", () => {
    const valid = signAccessToken({ id: USER_ID, role: "USER", tokenVersion: 1 });
    const decoded = verifyAccessToken(valid);
    expect(decoded.sub).toBe(USER_ID);
    expect(decoded.role).toBe("USER");
    expect(decoded.tv).toBe(1);

    const expired = jwt.sign(
      { sub: USER_ID, role: "USER", tv: 1, jti: "j1" },
      env.JWT_ACCESS_SECRET,
      { algorithm: "HS256", expiresIn: "-1s", issuer: env.JWT_ISSUER, audience: env.JWT_AUDIENCE }
    );
    expect(() => verifyAccessToken(expired)).toThrow(UnauthorizedError);

    const wrongIssuer = jwt.sign(
      { sub: USER_ID, role: "USER", tv: 1, jti: "j2" },
      env.JWT_ACCESS_SECRET,
      { algorithm: "HS256", expiresIn: "5m", issuer: "other-issuer", audience: env.JWT_AUDIENCE }
    );
    expect(() => verifyAccessToken(wrongIssuer)).toThrow(UnauthorizedError);

    const wrongAudience = jwt.sign(
      { sub: USER_ID, role: "USER", tv: 1, jti: "j3" },
      env.JWT_ACCESS_SECRET,
      { algorithm: "HS256", expiresIn: "5m", issuer: env.JWT_ISSUER, audience: "other-aud" }
    );
    expect(() => verifyAccessToken(wrongAudience)).toThrow(UnauthorizedError);

    const wrongSecret = jwt.sign(
      { sub: USER_ID, role: "USER", tv: 1, jti: "j4" },
      env.JWT_REFRESH_SECRET,
      { algorithm: "HS256", expiresIn: "5m", issuer: env.JWT_ISSUER, audience: env.JWT_AUDIENCE }
    );
    expect(() => verifyAccessToken(wrongSecret)).toThrow(UnauthorizedError);

    const wrongAlg = jwt.sign(
      { sub: USER_ID, role: "USER", tv: 1, jti: "j5" },
      env.JWT_ACCESS_SECRET,
      { algorithm: "HS512", expiresIn: "5m", issuer: env.JWT_ISSUER, audience: env.JWT_AUDIENCE }
    );
    expect(() => verifyAccessToken(wrongAlg)).toThrow(UnauthorizedError);
  });

  it("rejects valid JWT when user tokenVersion no longer matches or user is inactive", async () => {
    const token = signAccessToken({ id: USER_ID, role: "USER", tokenVersion: 1 });
    const service = new AuthService(
      makeMockRepo({
        findUserById: vi
          .fn()
          .mockResolvedValueOnce(await makeUser({ tokenVersion: 2 }))
          .mockResolvedValueOnce(await makeUser({ isActive: false })),
      })
    );

    await expect(service.authenticateAccessToken(token)).rejects.toBeInstanceOf(UnauthorizedError);
    await expect(service.authenticateAccessToken(token)).rejects.toBeInstanceOf(UnauthorizedError);
  });

  it("enforces session ownership and revokes all sessions on logoutAll and changePassword", async () => {
    const user = await makeUser();
    const revokeAll = vi.fn().mockResolvedValue(undefined);
    const updatePassword = vi.fn().mockResolvedValue(undefined);
    const service = new AuthService(
      makeMockRepo({
        findUserById: vi.fn().mockResolvedValue(user),
        findActiveSessionByIdForUser: vi.fn().mockResolvedValue(null),
        revokeAllUserSessionsAndBumpTokenVersionTx: revokeAll,
        updatePasswordAndRevokeAllSessionsTx: updatePassword,
      })
    );

    await expect(service.revokeSession(USER_ID, TOKEN_ID)).rejects.toBeInstanceOf(NotFoundError);
    await service.logoutAll(USER_ID);
    expect(revokeAll).toHaveBeenCalledWith(USER_ID);

    await service.changePassword(USER_ID, {
      currentPassword: STRONG_PASSWORD,
      newPassword: NEW_PASSWORD,
    });
    expect(updatePassword).toHaveBeenCalledTimes(1);
  });
});
