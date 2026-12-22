import { Prisma, type User, type UserProfile } from "@prisma/client";
import { prisma } from "../../config/database";
import type { UpdateUserAccountInput, UpsertUserProfileInput } from "./user.types";

export class UserRepository {
  async findById(userId: string): Promise<User | null> {
    return prisma.user.findFirst({
      where: { id: userId, deletedAt: null },
    });
  }

  async updateAccount(userId: string, data: UpdateUserAccountInput): Promise<User> {
    return prisma.user.update({
      where: { id: userId },
      data: { name: data.name },
    });
  }

  async findProfileByUserId(userId: string): Promise<UserProfile | null> {
    return prisma.userProfile.findUnique({
      where: { userId },
    });
  }

  async upsertProfile(userId: string, data: UpsertUserProfileInput): Promise<UserProfile> {
    const socialLinks =
      data.socialLinks === undefined
        ? undefined
        : data.socialLinks === null
          ? Prisma.DbNull
          : data.socialLinks;

    return prisma.userProfile.upsert({
      where: { userId },
      create: {
        userId,
        headline: data.headline ?? null,
        summary: data.summary ?? null,
        phone: data.phone ?? null,
        location: data.location ?? null,
        website: data.website ?? null,
        linkedIn: data.linkedIn ?? null,
        github: data.github ?? null,
        profileImage: data.profileImage ?? null,
        socialLinks,
      },
      update: {
        ...(data.headline !== undefined ? { headline: data.headline } : {}),
        ...(data.summary !== undefined ? { summary: data.summary } : {}),
        ...(data.phone !== undefined ? { phone: data.phone } : {}),
        ...(data.location !== undefined ? { location: data.location } : {}),
        ...(data.website !== undefined ? { website: data.website } : {}),
        ...(data.linkedIn !== undefined ? { linkedIn: data.linkedIn } : {}),
        ...(data.github !== undefined ? { github: data.github } : {}),
        ...(data.profileImage !== undefined ? { profileImage: data.profileImage } : {}),
        ...(socialLinks !== undefined ? { socialLinks } : {}),
      },
    });
  }
}
