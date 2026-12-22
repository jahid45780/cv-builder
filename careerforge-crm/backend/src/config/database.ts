import { PrismaClient } from "@prisma/client";
import { env } from "./env";
import { logger } from "./logger";

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

if (!env.isProduction) {
  globalForPrisma.prisma = prisma;
}

export type DatabaseStatus = "connected" | "not_configured" | "disconnected";

export interface DatabaseHealth {
  status: DatabaseStatus;
  connected: boolean;
  message: string;
}

/**
 * Checks real PostgreSQL connectivity without masking missing or failing connections.
 */
export async function checkDatabaseConnection(): Promise<DatabaseHealth> {
  if (!env.isDatabaseConfigured) {
    return {
      status: "not_configured",
      connected: false,
      message: "DATABASE_URL is not configured; PostgreSQL is not connected.",
    };
  }

  try {
    await prisma.$queryRaw`SELECT 1`;
    return {
      status: "connected",
      connected: true,
      message: "PostgreSQL connection verified.",
    };
  } catch (error) {
    logger.warn({ err: error }, "PostgreSQL connectivity check failed");
    return {
      status: "disconnected",
      connected: false,
      message: "PostgreSQL connection failed.",
    };
  }
}

export async function disconnectDatabase(): Promise<void> {
  if (env.isDatabaseConfigured) {
    await prisma.$disconnect();
  }
}
