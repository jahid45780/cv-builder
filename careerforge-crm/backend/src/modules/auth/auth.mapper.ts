import type { User } from "@prisma/client";
import type { AuthUserDTO, SessionDTO } from "./auth.types";

export interface SafeSessionRecord {
  id: string;
  familyId: string;
  userAgent: string | null;
  ipAddress: string | null;
  expiresAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

export function toAuthUserDTO(user: User): AuthUserDTO {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    isActive: user.isActive,
    emailVerifiedAt: user.emailVerifiedAt,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

export function toSessionDTO(session: SafeSessionRecord, isCurrent: boolean): SessionDTO {
  return {
    id: session.id,
    familyId: session.familyId,
    userAgent: session.userAgent,
    ipAddress: session.ipAddress,
    expiresAt: session.expiresAt,
    createdAt: session.createdAt,
    updatedAt: session.updatedAt,
    isCurrent,
  };
}
