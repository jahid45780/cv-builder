import type { Response } from "express";
import type { ApiSuccessResponse, PaginationMeta } from "../types/api";

interface SendSuccessOptions<T> {
  statusCode?: number;
  message?: string;
  data: T;
  meta?: PaginationMeta | null;
}

export function sendSuccess<T>(res: Response, options: SendSuccessOptions<T>): void {
  const payload: ApiSuccessResponse<T> = {
    success: true,
    message: options.message ?? "Operation completed successfully",
    data: options.data,
    meta: options.meta ?? null,
  };
  res.status(options.statusCode ?? 200).json(payload);
}
