import { z } from "zod";
import { safeHttpUrlSchema } from "../../utils/validation";

const optionalUrl = safeHttpUrlSchema.nullable().optional();

export const updateUserAccountSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(150),
});

export const upsertUserProfileSchema = z.object({
  headline: z.string().trim().max(200).nullable().optional(),
  summary: z.string().trim().max(5000).nullable().optional(),
  phone: z.string().trim().max(40).nullable().optional(),
  location: z.string().trim().max(150).nullable().optional(),
  website: optionalUrl,
  linkedIn: optionalUrl,
  github: optionalUrl,
  profileImage: optionalUrl,
  socialLinks: z.record(z.string().min(1).max(60), safeHttpUrlSchema).nullable().optional(),
});
