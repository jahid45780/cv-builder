import type { RefreshToken, User, UserRole } from "@prisma/client";
import { prisma } from "../../config/database";
import type { SafeSessionRecord } from "./auth.mapper";
import type { RequestClientMeta } from "./auth.types";

export type RefreshTokenWithUser = RefreshToken & { user: User };

export interface RotateRefreshTokenParams {
  currentTokenId: string;
  userId: string;
  familyId: string;
  newTokenHash: string;
  newExpiresAt: Date;
  clientMeta: RequestClientMeta;
}

export class AuthRepository {
  async findUserByEmail(email: string): Promise<User | null> {
    return prisma.user.findUnique({ where: { email } });
  }

  async findUserById(id: string): Promise<User | null> {
    return prisma.user.findUnique({ where: { id } });
  }

  async createUserWithProfile(data: {
    name: string;
    email: string;
    passwordHash: string;
    role: UserRole;
  }): Promise<User> {
    return prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          name: data.name,
          email: data.email,
          passwordHash: data.passwordHash,
          role: data.role,
          isActive: true,
        },
      });
      await tx.userProfile.create({
        data: { userId: user.id },
      });
      return user;
    });
  }

  async createRefreshToken(data: {
    userId: string;
    tokenHash: string;
    familyId: string;
    expiresAt: Date;
    clientMeta: RequestClientMeta;
  }): Promise<RefreshToken> {
    return prisma.refreshToken.create({
      data: {
        userId: data.userId,
        tokenHash: data.tokenHash,
        familyId: data.familyId,
        expiresAt: data.expiresAt,
        userAgent: data.clientMeta.userAgent,
        ipAddress: data.clientMeta.ipAddress,
      },
    });
  }

  async findRefreshTokenByHash(tokenHash: string): Promise<RefreshTokenWithUser | null> {
    return prisma.refreshToken.findUnique({
      where: { tokenHash },
      include: { user: true },
    });
  }

  /**
   * Concurrency-safe atomic refresh token rotation inside a DB transaction.
   * Returns `null` if the current token was already revoked by a concurrent request.
   */
  async rotateRefreshTokenTx(params: RotateRefreshTokenParams): Promise<RefreshToken | null> {
    return prisma.$transaction(async (tx) => {
      const now = new Date();
      const created = await tx.refreshToken.create({
        data: {
          userId: params.userId,
          tokenHash: params.newTokenHash,
          familyId: params.familyId,
          expiresAt: params.newExpiresAt,
          userAgent: params.clientMeta.userAgent,
          ipAddress: params.clientMeta.ipAddress,
        },
      });

      const updated = await tx.refreshToken.updateMany({
        where: { id: params.currentTokenId, revokedAt: null },
        data: {
          revokedAt: now,
          replacedByTokenId: created.id,
        },
      });

      if (updated.count !== 1) {
        // Concurrent request already consumed this token; rollback new token via error sentinel.
        await tx.refreshToken.delete({ where: { id: created.id } });
        return null;
      }

      return created;
    });
  }

  async revokeTokenByHash(tokenHash: string): Promise<number> {
    const result = await prisma.refreshToken.updateMany({
      where: { tokenHash, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    return result.count;
  }

  async revokeTokenFamily(familyId: string): Promise<number> {
    const result = await prisma.refreshToken.updateMany({
      where: { familyId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    return result.count;
  }

  async revokeAllUserSessionsAndBumpTokenVersionTx(userId: string): Promise<void> {
    await prisma.$transaction(async (tx) => {
      await tx.refreshToken.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      await tx.user.update({
        where: { id: userId },
        data: { tokenVersion: { increment: 1 } },
      });
    });
  }

  async updatePasswordAndRevokeAllSessionsTx(
    userId: string,
    newPasswordHash: string
  ): Promise<void> {
    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: userId },
        data: {
          passwordHash: newPasswordHash,
          tokenVersion: { increment: 1 },
        },
      });
      await tx.refreshToken.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    });
  }

  async listActiveSessions(userId: string): Promise<SafeSessionRecord[]> {
    return prisma.refreshToken.findMany({
      where: {
        userId,
        revokedAt: null,
        expiresAt: { gt: new Date() },
      },
      select: {
        id: true,
        familyId: true,
        userAgent: true,
        ipAddress: true,
        expiresAt: true,
        createdAt: true,
        updatedAt: true,
      },
      orderBy: [{ createdAt: "desc" }],
    });
  }

  async findSessionTokenHashByIdForUser(
    id: string,
    userId: string
  ): Promise<{ id: string; tokenHash: string } | null> {
    return prisma.refreshToken.findFirst({
      where: { id, userId, revokedAt: null },
      select: { id: true, tokenHash: true },
    });
  }

  async findActiveSessionByIdForUser(id: string, userId: string): Promise<{ id: string } | null> {
    return prisma.refreshToken.findFirst({
      where: { id, userId, revokedAt: null, expiresAt: { gt: new Date() } },
      select: { id: true },
    });
  }

  async revokeSessionByIdForUser(id: string, userId: string): Promise<number> {
    const result = await prisma.refreshToken.updateMany({
      where: { id, userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    return result.count;
  }
}
