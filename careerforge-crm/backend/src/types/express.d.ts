import type { AuthenticatedUser } from "./auth-context";

declare global {
  namespace Express {
    interface Request {
      requestId?: string;
      authUser?: AuthenticatedUser;
    }
  }
}

export {};
