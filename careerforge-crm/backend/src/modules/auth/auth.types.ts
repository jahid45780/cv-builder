import type { UserRole } from "@prisma/client";

export interface AuthUserDTO {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  emailVerifiedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface AuthLoginResponseDTO {
  accessToken: string;
  tokenType: "Bearer";
  expiresIn: string;
  user: AuthUserDTO;
}

export interface AuthRefreshResponseDTO {
  accessToken: string;
  tokenType: "Bearer";
  expiresIn: string;
}

export interface SessionDTO {
  id: string;
  familyId: string;
  userAgent: string | null;
  ipAddress: string | null;
  expiresAt: Date;
  createdAt: Date;
  updatedAt: Date;
  isCurrent: boolean;
}

export interface AccessTokenPayload {
  sub: string;
  role: UserRole;
  tv: number;
  jti: string;
  iat?: number;
  exp?: number;
  iss?: string;
  aud?: string;
}

export interface RequestClientMeta {
  userAgent: string | null;
  ipAddress: string | null;
}

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface ChangePasswordInput {
  currentPassword: string;
  newPassword: string;
}

export interface LoginResult {
  accessToken: string;
  expiresIn: string;
  user: AuthUserDTO;
  refreshToken: string;
  refreshExpiresAt: Date;
}

export interface RefreshResult {
  accessToken: string;
  expiresIn: string;
  refreshToken: string;
  refreshExpiresAt: Date;
}
