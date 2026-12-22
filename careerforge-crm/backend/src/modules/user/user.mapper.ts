import type { User, UserProfile } from "@prisma/client";
import type { UserAccountDTO, UserProfileDTO } from "./user.types";

/**
 * Strips sensitive account fields (passwordHash, tokenVersion, deletedAt).
 */
export function toUserAccountDTO(user: User): UserAccountDTO {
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

export function toUserProfileDTO(profile: UserProfile): UserProfileDTO {
  return {
    id: profile.id,
    userId: profile.userId,
    headline: profile.headline,
    summary: profile.summary,
    phone: profile.phone,
    location: profile.location,
    website: profile.website,
    linkedIn: profile.linkedIn,
    github: profile.github,
    profileImage: profile.profileImage,
    socialLinks:
      profile.socialLinks &&
      typeof profile.socialLinks === "object" &&
      !Array.isArray(profile.socialLinks)
        ? (profile.socialLinks as Record<string, string>)
        : null,
    createdAt: profile.createdAt,
    updatedAt: profile.updatedAt,
  };
}
