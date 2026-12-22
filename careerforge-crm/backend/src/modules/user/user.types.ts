import type { UserRole } from "@prisma/client";

export interface UserAccountDTO {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  emailVerifiedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface UserProfileDTO {
  id: string;
  userId: string;
  headline: string | null;
  summary: string | null;
  phone: string | null;
  location: string | null;
  website: string | null;
  linkedIn: string | null;
  github: string | null;
  profileImage: string | null;
  socialLinks: Record<string, string> | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface UpdateUserAccountInput {
  name: string;
}

export interface UpsertUserProfileInput {
  headline?: string | null;
  summary?: string | null;
  phone?: string | null;
  location?: string | null;
  website?: string | null;
  linkedIn?: string | null;
  github?: string | null;
  profileImage?: string | null;
  socialLinks?: Record<string, string> | null;
}
