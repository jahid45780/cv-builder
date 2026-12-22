import { Prisma } from "@prisma/client";
import {
  type AppError,
  BadRequestError,
  ConflictError,
  NotFoundError,
  ServiceUnavailableError,
} from "../errors";

/**
 * Converts Prisma errors into safe operational AppErrors without leaking SQL or connection strings.
 */
export function mapPrismaError(error: unknown): AppError | null {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    switch (error.code) {
      case "P2002":
        return new ConflictError("A record with this unique value already exists");
      case "P2025":
        return new NotFoundError("Record");
      case "P2003":
        return new BadRequestError("Referenced record does not exist or cannot be removed");
      case "P2022":
        return new ServiceUnavailableError("Database schema mismatch detected", "SCHEMA_MISMATCH");
      default:
        return new BadRequestError("Database request could not be completed");
    }
  }

  if (error instanceof Prisma.PrismaClientValidationError) {
    return new BadRequestError("Invalid database query parameters");
  }

  if (
    error instanceof Prisma.PrismaClientInitializationError ||
    error instanceof Prisma.PrismaClientRustPanicError
  ) {
    return new ServiceUnavailableError(
      "Database service is currently unavailable",
      "DATABASE_UNAVAILABLE"
    );
  }

  return null;
}
