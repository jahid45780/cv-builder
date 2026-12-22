import bcrypt from "bcrypt";
import crypto from "crypto";
import jwt, { type SignOptions } from "jsonwebtoken";
import { env } from "../../config/env";
import { logger } from "../../config/logger";
import { BadRequestError, ConflictError, NotFoundError, UnauthorizedError } from "../../errors";
import type { AuthenticatedUser } from "../../types/auth-context";
import { ACCESS_TOKEN_ALGORITHM, REFRESH_TOKEN_BYTES } from "./auth.constants";
import { toAuthUserDTO, toSessionDTO } from "./auth.mapper";
import { AuthRepository } from "./auth.repository";
import type {
  AccessTokenPayload,
  AuthUserDTO,
  ChangePasswordInput,
  LoginInput,
  LoginResult,
  RefreshResult,
  RegisterInput,
  RequestClientMeta,
  SessionDTO,
} from "./auth.types";

let cachedDummyHash: string | null = null;

async function getDummyHash(): Promise<string> {
  if (!cachedDummyHash) {
    cachedDummyHash = await bcrypt.hash(
      crypto.randomBytes(24).toString("hex"),
      env.BCRYPT_SALT_ROUNDS
    );
  }
  return cachedDummyHash;
}

export function generateOpaqueRefreshToken(): string {
  return crypto.randomBytes(REFRESH_TOKEN_BYTES).toString("base64url");
}

export function hashRefreshToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken, "utf8").digest("hex");
}

export function computeRefreshExpiryDate(): Date {
  return new Date(Date.now() + env.JWT_REFRESH_EXPIRES_DAYS * 24 * 60 * 60 * 1000);
}

export function signAccessToken(user: {
  id: string;
  role: "USER" | "ADMIN";
  tokenVersion: number;
}): string {
  const payload: Omit<AccessTokenPayload, "iat" | "exp" | "iss" | "aud"> = {
    sub: user.id,
    role: user.role,
    tv: user.tokenVersion,
    jti: crypto.randomUUID(),
  };

  const options: SignOptions = {
    algorithm: ACCESS_TOKEN_ALGORITHM,
    expiresIn: env.JWT_ACCESS_EXPIRES_IN as SignOptions["expiresIn"],
    issuer: env.JWT_ISSUER,
    audience: env.JWT_AUDIENCE,
  };

  return jwt.sign(payload, env.JWT_ACCESS_SECRET, options);
}

export function verifyAccessToken(token: string): AccessTokenPayload {
  try {
    const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET, {
      algorithms: [ACCESS_TOKEN_ALGORITHM],
      issuer: env.JWT_ISSUER,
      audience: env.JWT_AUDIENCE,
    });

    if (typeof decoded !== "object" || decoded === null) {
      throw new UnauthorizedError("Invalid access token");
    }

    const sub = decoded.sub;
    const role = (decoded as Record<string, unknown>).role;
    const tv = (decoded as Record<string, unknown>).tv;
    const jti = (decoded as Record<string, unknown>).jti;

    if (
      typeof sub !== "string" ||
      (role !== "USER" && role !== "ADMIN") ||
      typeof tv !== "number" ||
      !Number.isInteger(tv) ||
      typeof jti !== "string"
    ) {
      throw new UnauthorizedError("Invalid access token claims");
    }

    return {
      sub,
      role,
      tv,
      jti,
      iat: typeof decoded.iat === "number" ? decoded.iat : undefined,
      exp: typeof decoded.exp === "number" ? decoded.exp : undefined,
      iss: typeof decoded.iss === "string" ? decoded.iss : undefined,
      aud: typeof decoded.aud === "string" ? decoded.aud : undefined,
    };
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      throw error;
    }
    if (error instanceof jwt.TokenExpiredError) {
      throw new UnauthorizedError("Access token has expired");
    }
    throw new UnauthorizedError("Invalid access token");
  }
}

export class AuthService {
  constructor(private readonly repository: AuthRepository = new AuthRepository()) {}

  async register(input: RegisterInput): Promise<AuthUserDTO> {
    const normalizedEmail = input.email.trim().toLowerCase();
    const existing = await this.repository.findUserByEmail(normalizedEmail);
    if (existing) {
      throw new ConflictError("An account with this email already exists");
    }

    const passwordHash = await bcrypt.hash(input.password, env.BCRYPT_SALT_ROUNDS);
    const created = await this.repository.createUserWithProfile({
      name: input.name.trim(),
      email: normalizedEmail,
      passwordHash,
      // Public registration strictly assigns the standard non-privileged role.
      role: "USER",
    });

    logger.info({ event: "auth_user_registered", userId: created.id }, "User registered");
    return toAuthUserDTO(created);
  }

  async login(input: LoginInput, clientMeta: RequestClientMeta): Promise<LoginResult> {
    const normalizedEmail = input.email.trim().toLowerCase();
    const user = await this.repository.findUserByEmail(normalizedEmail);

    if (!user || user.deletedAt !== null || !user.isActive) {
      const dummyHash = await getDummyHash();
      await bcrypt.compare(input.password, dummyHash);
      logger.warn({ event: "auth_login_failed", reason: "invalid_or_inactive" }, "Login rejected");
      throw new UnauthorizedError("Invalid email or password");
    }

    const passwordMatches = await bcrypt.compare(input.password, user.passwordHash);
    if (!passwordMatches) {
      logger.warn({ event: "auth_login_failed", userId: user.id }, "Login rejected");
      throw new UnauthorizedError("Invalid email or password");
    }

    const accessToken = signAccessToken(user);
    const refreshToken = generateOpaqueRefreshToken();
    const refreshTokenHash = hashRefreshToken(refreshToken);
    const refreshExpiresAt = computeRefreshExpiryDate();
    const familyId = crypto.randomUUID();

    await this.repository.createRefreshToken({
      userId: user.id,
      tokenHash: refreshTokenHash,
      familyId,
      expiresAt: refreshExpiresAt,
      clientMeta,
    });

    logger.info({ event: "auth_login_succeeded", userId: user.id, familyId }, "User logged in");

    return {
      accessToken,
      expiresIn: env.JWT_ACCESS_EXPIRES_IN,
      user: toAuthUserDTO(user),
      refreshToken,
      refreshExpiresAt,
    };
  }

  async refresh(
    rawRefreshToken: string | undefined,
    clientMeta: RequestClientMeta
  ): Promise<RefreshResult> {
    if (!rawRefreshToken) {
      throw new UnauthorizedError("Refresh token is missing");
    }

    const tokenHash = hashRefreshToken(rawRefreshToken);
    const record = await this.repository.findRefreshTokenByHash(tokenHash);

    if (!record) {
      throw new UnauthorizedError("Invalid refresh token");
    }

    // Reuse detection: presenting an already-revoked token compromises the entire family.
    if (record.revokedAt !== null) {
      await this.repository.revokeTokenFamily(record.familyId);
      logger.warn(
        {
          event: "refresh_token_reuse_detected",
          userId: record.userId,
          familyId: record.familyId,
        },
        "Refresh token reuse detected; token family revoked"
      );
      throw new UnauthorizedError("Refresh token has been revoked");
    }

    if (record.expiresAt.getTime() <= Date.now()) {
      await this.repository.revokeTokenFamily(record.familyId);
      throw new UnauthorizedError("Refresh token has expired");
    }

    if (!record.user.isActive || record.user.deletedAt !== null) {
      await this.repository.revokeTokenFamily(record.familyId);
      throw new UnauthorizedError("Account is inactive or unavailable");
    }

    const nextRefreshToken = generateOpaqueRefreshToken();
    const nextTokenHash = hashRefreshToken(nextRefreshToken);
    const nextExpiresAt = computeRefreshExpiryDate();

    const rotated = await this.repository.rotateRefreshTokenTx({
      currentTokenId: record.id,
      userId: record.userId,
      familyId: record.familyId,
      newTokenHash: nextTokenHash,
      newExpiresAt: nextExpiresAt,
      clientMeta,
    });

    if (!rotated) {
      await this.repository.revokeTokenFamily(record.familyId);
      logger.warn(
        {
          event: "refresh_token_concurrent_reuse",
          userId: record.userId,
          familyId: record.familyId,
        },
        "Concurrent refresh rotation conflict; token family revoked"
      );
      throw new UnauthorizedError("Refresh token has already been used");
    }

    const accessToken = signAccessToken(record.user);
    return {
      accessToken,
      expiresIn: env.JWT_ACCESS_EXPIRES_IN,
      refreshToken: nextRefreshToken,
      refreshExpiresAt: nextExpiresAt,
    };
  }

  async logout(rawRefreshToken: string | undefined): Promise<void> {
    if (!rawRefreshToken) {
      return;
    }
    const tokenHash = hashRefreshToken(rawRefreshToken);
    await this.repository.revokeTokenByHash(tokenHash);
  }

  async logoutAll(userId: string): Promise<void> {
    await this.repository.revokeAllUserSessionsAndBumpTokenVersionTx(userId);
    logger.info({ event: "auth_logout_all", userId }, "All user sessions revoked");
  }

  async listSessions(userId: string, currentRawRefreshToken?: string): Promise<SessionDTO[]> {
    let currentSessionId: string | null = null;
    if (currentRawRefreshToken) {
      const currentRecord = await this.repository.findRefreshTokenByHash(
        hashRefreshToken(currentRawRefreshToken)
      );
      if (currentRecord && currentRecord.userId === userId && currentRecord.revokedAt === null) {
        currentSessionId = currentRecord.id;
      }
    }

    const sessions = await this.repository.listActiveSessions(userId);
    return sessions.map((session) => toSessionDTO(session, session.id === currentSessionId));
  }

  async revokeSession(userId: string, sessionId: string): Promise<void> {
    const existing = await this.repository.findActiveSessionByIdForUser(sessionId, userId);
    if (!existing) {
      throw new NotFoundError("Session");
    }
    await this.repository.revokeSessionByIdForUser(sessionId, userId);
  }

  async getCurrentUser(userId: string): Promise<AuthUserDTO> {
    const user = await this.repository.findUserById(userId);
    if (!user || user.deletedAt !== null || !user.isActive) {
      throw new UnauthorizedError("Account is inactive or unavailable");
    }
    return toAuthUserDTO(user);
  }

  async changePassword(userId: string, input: ChangePasswordInput): Promise<void> {
    const user = await this.repository.findUserById(userId);
    if (!user || user.deletedAt !== null || !user.isActive) {
      throw new UnauthorizedError("Account is inactive or unavailable");
    }

    const matches = await bcrypt.compare(input.currentPassword, user.passwordHash);
    if (!matches) {
      throw new UnauthorizedError("Current password is incorrect");
    }

    if (input.currentPassword === input.newPassword) {
      throw new BadRequestError("New password must be different from the current password");
    }

    const newPasswordHash = await bcrypt.hash(input.newPassword, env.BCRYPT_SALT_ROUNDS);
    await this.repository.updatePasswordAndRevokeAllSessionsTx(userId, newPasswordHash);
    logger.info(
      { event: "auth_password_changed", userId },
      "Password updated and active sessions revoked"
    );
  }

  async authenticateAccessToken(token: string): Promise<AuthenticatedUser> {
    const payload = verifyAccessToken(token);
    const user = await this.repository.findUserById(payload.sub);

    if (!user || user.deletedAt !== null || !user.isActive) {
      throw new UnauthorizedError("Account is inactive or unavailable");
    }

    if (user.tokenVersion !== payload.tv) {
      throw new UnauthorizedError("Access token has been invalidated");
    }

    return {
      id: user.id,
      email: user.email,
      role: user.role,
      tokenVersion: user.tokenVersion,
    };
  }
}
