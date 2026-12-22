import type { UserRole } from "@prisma/client";

/**
 * Authenticated principal shape populated by Phase 6 JWT verification middleware.
 * Never populate this from client-supplied headers, query params, or request bodies.
 */
export interface AuthenticatedUser {
  id: string;
  email: string;
  role: UserRole;
  tokenVersion: number;
}
