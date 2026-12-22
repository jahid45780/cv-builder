import crypto from "crypto";
import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const httpOriginSchema = z
  .string()
  .url("CLIENT_URL must be a valid URL")
  .refine(
    (value) => {
      try {
        const protocol = new URL(value).protocol;
        return protocol === "http:" || protocol === "https:";
      } catch {
        return false;
      }
    },
    { message: "CLIENT_URL must use http:// or https://" }
  );

const postgresUrlSchema = z
  .string()
  .optional()
  .default("")
  .transform((value) => value.trim())
  .refine(
    (value) => value === "" || value.startsWith("postgresql://") || value.startsWith("postgres://"),
    { message: "DATABASE_URL must start with postgresql:// or postgres:// when provided" }
  );

const durationSchema = z
  .string()
  .trim()
  .regex(/^\d+[smhd]$/, "Duration must be a number followed by s, m, h, or d (e.g. 15m)");

const rawEnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().min(1).max(65535).default(5000),
  DATABASE_URL: postgresUrlSchema,
  JWT_ACCESS_SECRET: z.string().optional().default(""),
  JWT_REFRESH_SECRET: z.string().optional().default(""),
  JWT_ACCESS_EXPIRES_IN: durationSchema.default("15m"),
  JWT_REFRESH_EXPIRES_DAYS: z.coerce.number().int().min(1).max(90).default(7),
  JWT_ISSUER: z.string().trim().min(1).max(120).default("careerforge-crm-api"),
  JWT_AUDIENCE: z.string().trim().min(1).max(120).default("careerforge-crm-client"),
  BCRYPT_SALT_ROUNDS: z.coerce.number().int().min(10).max(15).default(12),
  COOKIE_SAMESITE: z.enum(["strict", "lax", "none"]).optional(),
  CLIENT_URL: httpOriginSchema.default("http://localhost:3000"),
  ENABLE_SWAGGER: z
    .enum(["true", "false"])
    .optional()
    .transform((value) => (value === undefined ? undefined : value === "true")),
});

function failConfig(message: string, details?: Record<string, string[] | undefined>): never {
  const detailText = details ? ` ${JSON.stringify(details)}` : "";
  process.stderr.write(`[ENV ERROR] ${message}${detailText}\n`);
  process.exit(1);
}

const parsed = rawEnvSchema.safeParse(process.env);

if (!parsed.success) {
  failConfig("Invalid backend environment configuration", z.flattenError(parsed.error).fieldErrors);
}

const isProduction = parsed.data.NODE_ENV === "production";
const accessSecret = parsed.data.JWT_ACCESS_SECRET.trim();
const refreshSecret = parsed.data.JWT_REFRESH_SECRET.trim();
const cookieSameSite = parsed.data.COOKIE_SAMESITE ?? (isProduction ? "strict" : "lax");

if (isProduction) {
  if (accessSecret.length < 32 || refreshSecret.length < 32) {
    failConfig(
      "JWT_ACCESS_SECRET and JWT_REFRESH_SECRET must each be at least 32 characters in production."
    );
  }
  if (accessSecret === refreshSecret) {
    failConfig("JWT_ACCESS_SECRET and JWT_REFRESH_SECRET must be distinct in production.");
  }
}

export const env = {
  NODE_ENV: parsed.data.NODE_ENV,
  isProduction,
  PORT: parsed.data.PORT,
  DATABASE_URL: parsed.data.DATABASE_URL,
  isDatabaseConfigured: parsed.data.DATABASE_URL.length > 0,
  JWT_ACCESS_SECRET: accessSecret || crypto.randomBytes(32).toString("hex"),
  JWT_REFRESH_SECRET: refreshSecret || crypto.randomBytes(32).toString("hex"),
  JWT_ACCESS_EXPIRES_IN: parsed.data.JWT_ACCESS_EXPIRES_IN,
  JWT_REFRESH_EXPIRES_DAYS: parsed.data.JWT_REFRESH_EXPIRES_DAYS,
  JWT_ISSUER: parsed.data.JWT_ISSUER,
  JWT_AUDIENCE: parsed.data.JWT_AUDIENCE,
  BCRYPT_SALT_ROUNDS: parsed.data.BCRYPT_SALT_ROUNDS,
  COOKIE_SAMESITE: cookieSameSite,
  hasEphemeralJwtSecrets: accessSecret.length === 0 || refreshSecret.length === 0,
  CLIENT_URL: new URL(parsed.data.CLIENT_URL).origin,
  ENABLE_SWAGGER: parsed.data.ENABLE_SWAGGER ?? !isProduction,
} as const;
