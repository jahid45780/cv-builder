import { DEFAULT_LIMIT, DEFAULT_PAGE, MAX_LIMIT } from "../constants/pagination";
import type { PaginationMeta, PaginationParams } from "../types/api";

export function parsePagination(page?: number, limit?: number): PaginationParams {
  const safePage = Number.isInteger(page) && (page ?? 0) >= 1 ? (page as number) : DEFAULT_PAGE;
  const rawLimit = Number.isInteger(limit) && (limit ?? 0) >= 1 ? (limit as number) : DEFAULT_LIMIT;
  const safeLimit = Math.min(rawLimit, MAX_LIMIT);

  return {
    page: safePage,
    limit: safeLimit,
    skip: (safePage - 1) * safeLimit,
  };
}

export function buildPaginationMeta(total: number, page: number, limit: number): PaginationMeta {
  const totalPages = Math.max(1, Math.ceil(total / limit));
  return {
    page,
    limit,
    total,
    totalPages,
    hasNextPage: page < totalPages,
    hasPreviousPage: page > 1,
  };
}
