import { Prisma } from "@prisma/client";
import { describe, expect, it } from "vitest";
import { buildPaginationMeta, parsePagination } from "../src/utils/pagination";
import { mapPrismaError } from "../src/utils/prisma-error";
import { toSlug } from "../src/utils/slug";
import { safeHttpUrlSchema, uuidParamSchema } from "../src/utils/validation";

describe("pagination utilities", () => {
  it("uses defaults for missing or invalid values and caps limit at MAX_LIMIT", () => {
    expect(parsePagination(undefined, undefined)).toEqual({ page: 1, limit: 20, skip: 0 });
    expect(parsePagination(0, 500)).toEqual({ page: 1, limit: 100, skip: 0 });
    expect(parsePagination(3, 10)).toEqual({ page: 3, limit: 10, skip: 20 });
  });

  it("builds accurate pagination metadata including edge cases", () => {
    expect(buildPaginationMeta(0, 1, 20)).toEqual({
      page: 1,
      limit: 20,
      total: 0,
      totalPages: 1,
      hasNextPage: false,
      hasPreviousPage: false,
    });
    expect(buildPaginationMeta(45, 2, 20)).toEqual({
      page: 2,
      limit: 20,
      total: 45,
      totalPages: 3,
      hasNextPage: true,
      hasPreviousPage: true,
    });
  });
});

describe("slug & validation utilities", () => {
  it("normalizes titles into URL-safe slugs", () => {
    expect(toSlug("Senior Full-Stack Engineer (2026)!")).toBe("senior-full-stack-engineer-2026");
  });

  it("accepts only http/https URLs and rejects javascript: URLs", () => {
    expect(safeHttpUrlSchema.safeParse("https://example.com/job").success).toBe(true);
    expect(safeHttpUrlSchema.safeParse("http://localhost:3000").success).toBe(true);
    expect(safeHttpUrlSchema.safeParse("javascript:alert(1)").success).toBe(false);
    expect(safeHttpUrlSchema.safeParse("ftp://example.com/file").success).toBe(false);
  });

  it("validates UUID path params strictly", () => {
    expect(
      uuidParamSchema.safeParse({ id: "550e8400-e29b-41d4-a716-446655440000" }).success
    ).toBe(true);
    expect(uuidParamSchema.safeParse({ id: "not-a-uuid" }).success).toBe(false);
  });
});

describe("mapPrismaError", () => {
  const clientVersion = "6.12.0";

  it("maps known Prisma errors safely without leaking SQL", () => {
    const p2002 = new Prisma.PrismaClientKnownRequestError("Unique failed on email", {
      code: "P2002",
      clientVersion,
    });
    const mappedConflict = mapPrismaError(p2002);
    expect(mappedConflict?.statusCode).toBe(409);
    expect(mappedConflict?.message).not.toContain("email");

    const p2025 = new Prisma.PrismaClientKnownRequestError("Record not found", {
      code: "P2025",
      clientVersion,
    });
    expect(mapPrismaError(p2025)?.statusCode).toBe(404);

    const p2003 = new Prisma.PrismaClientKnownRequestError("FK failed", {
      code: "P2003",
      clientVersion,
    });
    expect(mapPrismaError(p2003)?.statusCode).toBe(400);

    const p2022 = new Prisma.PrismaClientKnownRequestError("Column missing", {
      code: "P2022",
      clientVersion,
    });
    expect(mapPrismaError(p2022)?.statusCode).toBe(503);
  });

  it("maps initialization errors to 503 and ignores non-Prisma errors", () => {
    const initErr = new Prisma.PrismaClientInitializationError("postgres://secret", clientVersion);
    const mappedInit = mapPrismaError(initErr);
    expect(mappedInit?.statusCode).toBe(503);
    expect(mappedInit?.message).not.toContain("secret");

    expect(mapPrismaError(new Error("boom"))).toBeNull();
  });
});
