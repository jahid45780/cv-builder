import { z } from "zod";

const httpUrlSchema = z
  .string()
  .url("NEXT_PUBLIC_API_URL must be a valid URL (e.g. http://localhost:5000/api/v1)")
  .refine(
    (value) => {
      try {
        const protocol = new URL(value).protocol;
        return protocol === "http:" || protocol === "https:";
      } catch {
        return false;
      }
    },
    { message: "NEXT_PUBLIC_API_URL must use http:// or https://" }
  );

const frontendEnvSchema = z.object({
  apiUrl: httpUrlSchema.default("http://localhost:5000/api/v1"),
});

const rawApiUrl = process.env.NEXT_PUBLIC_API_URL?.trim();
const parsed = frontendEnvSchema.safeParse({
  apiUrl: rawApiUrl ? rawApiUrl : undefined,
});

if (!parsed.success) {
  const details = parsed.error.issues.map((issue) => issue.message).join("; ");
  throw new Error(`Invalid frontend environment configuration: ${details}`);
}

/**
 * Validated public frontend configuration.
 * Only NEXT_PUBLIC_* variables belong here; never reference server secrets.
 */
export const publicEnv = {
  apiUrl: parsed.data.apiUrl.replace(/\/+$/, ""),
} as const;
