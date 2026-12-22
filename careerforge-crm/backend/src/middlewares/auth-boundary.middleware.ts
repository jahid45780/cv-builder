import type { NextFunction, Request, Response } from "express";
import { UnauthorizedError } from "../errors";

/**
 * Authentication Boundary Guard.
 *
 * Strictly rejects any request lacking a server-verified `req.authUser`.
 * Never trusts client-supplied user IDs, headers, query parameters, or body fields.
 */
export function requireAuthenticatedUser(req: Request, _res: Response, next: NextFunction): void {
  if (!req.authUser?.id) {
    next(new UnauthorizedError("Authentication required"));
    return;
  }

  next();
}
