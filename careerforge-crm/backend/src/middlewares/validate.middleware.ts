import type { NextFunction, Request, Response } from "express";
import type { ZodTypeAny } from "zod";
import { UnauthorizedError } from "../errors";

export interface ValidationSchemas {
  body?: ZodTypeAny;
  query?: ZodTypeAny;
  params?: ZodTypeAny;
}

export interface ValidatedRequestData {
  body?: unknown;
  query?: unknown;
  params?: unknown;
}

export function validateRequest(schemas: ValidationSchemas) {
  return (req: Request, res: Response, next: NextFunction): void => {
    try {
      const validated: ValidatedRequestData = {};

      if (schemas.params) {
        validated.params = schemas.params.parse(req.params);
      }
      if (schemas.query) {
        validated.query = schemas.query.parse(req.query);
      }
      if (schemas.body) {
        validated.body = schemas.body.parse(req.body);
      }

      res.locals.validated = validated;
      next();
    } catch (error) {
      next(error);
    }
  };
}

/**
 * Extracts authenticated user id from server-verified request context.
 * Never reads client-supplied headers, query params, or request bodies.
 */
export function getAuthenticatedUserId(req: Request): string {
  if (!req.authUser?.id) {
    throw new UnauthorizedError("Authentication required");
  }
  return req.authUser.id;
}

export function getValidatedBody<T>(res: Response): T {
  return (res.locals.validated as ValidatedRequestData | undefined)?.body as T;
}

export function getValidatedQuery<T>(res: Response): T {
  return (res.locals.validated as ValidatedRequestData | undefined)?.query as T;
}

export function getValidatedParams<T>(res: Response): T {
  return (res.locals.validated as ValidatedRequestData | undefined)?.params as T;
}
