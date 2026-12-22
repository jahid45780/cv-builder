import type { NextFunction, Request, Response } from "express";
import { z, ZodError } from "zod";
import { env } from "../config/env";
import { logger } from "../config/logger";
import { AppError } from "../errors";
import { mapPrismaError } from "../utils/prisma-error";

export { AppError } from "../errors";

export function errorMiddleware(
  err: Error,
  req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof ZodError) {
    res.status(400).json({
      success: false,
      error: {
        code: "VALIDATION_ERROR",
        message: "Invalid request payload",
        details: z.flattenError(err).fieldErrors,
      },
    });
    return;
  }

  if (err instanceof SyntaxError && "status" in err && err.status === 400) {
    res.status(400).json({
      success: false,
      error: {
        code: "INVALID_JSON",
        message: "Malformed JSON request body",
      },
    });
    return;
  }

  const mappedPrismaError = mapPrismaError(err);
  if (mappedPrismaError) {
    logger.warn(
      { code: mappedPrismaError.code, requestId: req.requestId, method: req.method },
      "Database error mapped safely"
    );
    res.status(mappedPrismaError.statusCode).json({
      success: false,
      error: {
        code: mappedPrismaError.code,
        message: mappedPrismaError.message,
      },
    });
    return;
  }

  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      success: false,
      error: {
        code: err.code,
        message: err.message,
        ...(err.details !== undefined ? { details: err.details } : {}),
      },
    });
    return;
  }

  logger.error(
    { err, requestId: req.requestId, method: req.method, url: req.originalUrl },
    "Unhandled server error"
  );

  res.status(500).json({
    success: false,
    error: {
      code: "INTERNAL_SERVER_ERROR",
      message: env.isProduction ? "An unexpected error occurred" : err.message,
      ...(env.isProduction ? {} : { stack: err.stack }),
    },
  });
}
