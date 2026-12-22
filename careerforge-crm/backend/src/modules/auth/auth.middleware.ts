import type { UserRole } from "@prisma/client";
import type { CookieOptions, NextFunction, Request, RequestHandler, Response } from "express";
import rateLimit from "express-rate-limit";
import { env } from "../../config/env";
import { ForbiddenError, UnauthorizedError } from "../../errors";
import {
  AUTH_RATE_LIMITS,
  CSRF_CUSTOM_HEADER,
  REFRESH_TOKEN_COOKIE_NAME,
  REFRESH_TOKEN_COOKIE_PATH,
} from "./auth.constants";
import { AuthService } from "./auth.service";

function parseCookieHeader(header: string | undefined): Record<string, string> {
  if (!header) {
    return {};
  }
  const cookies: Record<string, string> = {};
  for (const part of header.split(";")) {
    const index = part.indexOf("=");
    if (index <= 0) {
      continue;
    }
    const key = part.slice(0, index).trim();
    const rawValue = part.slice(index + 1).trim();
    try {
      cookies[key] = decodeURIComponent(rawValue);
    } catch {
      cookies[key] = rawValue;
    }
  }
  return cookies;
}

export function readRefreshCookie(req: Request): string | undefined {
  const cookies = parseCookieHeader(req.headers.cookie);
  const value = cookies[REFRESH_TOKEN_COOKIE_NAME];
  return value && value.length > 0 ? value : undefined;
}

export function getRefreshCookieOptions(expires?: Date): CookieOptions {
  return {
    httpOnly: true,
    secure: env.isProduction || env.COOKIE_SAMESITE === "none",
    sameSite: env.COOKIE_SAMESITE,
    path: REFRESH_TOKEN_COOKIE_PATH,
    ...(expires ? { expires } : {}),
  };
}

export function setRefreshCookie(res: Response, rawToken: string, expiresAt: Date): void {
  res.cookie(REFRESH_TOKEN_COOKIE_NAME, rawToken, getRefreshCookieOptions(expiresAt));
}

export function clearRefreshCookie(res: Response): void {
  res.clearCookie(REFRESH_TOKEN_COOKIE_NAME, getRefreshCookieOptions());
}

function extractBearerToken(req: Request): string | null | undefined {
  const authHeader = req.headers.authorization;
  if (!authHeader) {
    return undefined;
  }
  const parts = authHeader.trim().split(/\s+/);
  if (parts.length !== 2 || parts[0] !== "Bearer" || !parts[1]) {
    return null;
  }
  return parts[1];
}

const PUBLIC_AUTH_BYPASS_PATHS = new Set([
  "/health",
  "/auth/register",
  "/auth/login",
  "/auth/refresh",
  "/auth/logout",
]);

/**
 * Global context middleware plugged into `createApp({ authContextMiddleware })`.
 * - Missing `Authorization` header: leaves `req.authUser` unset so public routes continue
 *   and protected routes fail closed via `requireAuthenticatedUser` (401).
 * - Public lifecycle paths (`/health`, `/auth/register|login|refresh|logout`): skip stale Bearer checks.
 * - Present `Authorization` header elsewhere: verifies HS256 JWT + active DB user + tokenVersion.
 */
export function createAuthContextMiddleware(
  authService: AuthService = new AuthService()
): RequestHandler {
  return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    if (PUBLIC_AUTH_BYPASS_PATHS.has(req.path)) {
      next();
      return;
    }

    const token = extractBearerToken(req);
    if (token === undefined) {
      next();
      return;
    }
    if (token === null) {
      next(new UnauthorizedError("Invalid Authorization header format"));
      return;
    }

    try {
      req.authUser = await authService.authenticateAccessToken(token);
      next();
    } catch (error) {
      next(error);
    }
  };
}

/**
 * Strict route-level authentication guard requiring a valid Bearer access token.
 */
export function createAuthenticateAccessToken(
  authService: AuthService = new AuthService()
): RequestHandler {
  return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    if (req.authUser?.id) {
      next();
      return;
    }

    const token = extractBearerToken(req);
    if (!token) {
      next(new UnauthorizedError("Authentication required"));
      return;
    }

    try {
      req.authUser = await authService.authenticateAccessToken(token);
      next();
    } catch (error) {
      next(error);
    }
  };
}

/**
 * Reusable RBAC guard checking trusted server-side `req.authUser.role`.
 */
export function requireRole(...allowedRoles: UserRole[]): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.authUser?.id) {
      next(new UnauthorizedError("Authentication required"));
      return;
    }
    if (!allowedRoles.includes(req.authUser.role)) {
      next(new ForbiddenError("You do not have permission to access this resource"));
      return;
    }
    next();
  };
}

/**
 * Defense-in-depth CSRF guard for cookie-authenticated endpoints (/refresh, /logout).
 * Requires exact trusted Origin when present (or matching Referer) plus a non-simple custom header.
 */
export function requireCsrfProtection(req: Request, _res: Response, next: NextFunction): void {
  const originHeader = req.headers.origin;
  const refererHeader = req.headers.referer;

  if (typeof originHeader === "string" && originHeader.length > 0) {
    if (originHeader !== env.CLIENT_URL) {
      next(new ForbiddenError("Invalid request origin"));
      return;
    }
  } else if (typeof refererHeader === "string" && refererHeader.length > 0) {
    try {
      const refererOrigin = new URL(refererHeader).origin;
      if (refererOrigin !== env.CLIENT_URL) {
        next(new ForbiddenError("Invalid request referer"));
        return;
      }
    } catch {
      next(new ForbiddenError("Invalid request referer"));
      return;
    }
  }

  const customHeader = req.headers[CSRF_CUSTOM_HEADER];
  if (typeof customHeader !== "string" || customHeader.trim().length === 0) {
    next(new ForbiddenError("Missing required CSRF protection header"));
    return;
  }

  next();
}

function createAuthRateLimiter(config: { windowMs: number; max: number }, message: string) {
  return rateLimit({
    windowMs: config.windowMs,
    max: config.max,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      success: false,
      error: {
        code: "RATE_LIMITED",
        message,
      },
    },
  });
}

export const registerRateLimiter = createAuthRateLimiter(
  AUTH_RATE_LIMITS.register,
  "Too many registration attempts. Please try again later."
);

export const loginRateLimiter = createAuthRateLimiter(
  AUTH_RATE_LIMITS.login,
  "Too many login attempts. Please try again later."
);

export const refreshRateLimiter = createAuthRateLimiter(
  AUTH_RATE_LIMITS.refresh,
  "Too many token refresh attempts. Please try again later."
);

export const changePasswordRateLimiter = createAuthRateLimiter(
  AUTH_RATE_LIMITS.changePassword,
  "Too many password change attempts. Please try again later."
);
