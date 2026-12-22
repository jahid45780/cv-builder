import { Router } from "express";
import { validateRequest } from "../../middlewares/validate.middleware";
import { asyncHandler } from "../../utils/async-handler";
import { AuthController } from "./auth.controller";
import {
  changePasswordRateLimiter,
  createAuthenticateAccessToken,
  loginRateLimiter,
  refreshRateLimiter,
  requireCsrfProtection,
  registerRateLimiter,
} from "./auth.middleware";
import { AuthService } from "./auth.service";
import {
  changePasswordSchema,
  loginSchema,
  registerSchema,
  sessionIdParamSchema,
} from "./auth.validation";

export function createAuthRouter(authService: AuthService = new AuthService()): Router {
  const router = Router();
  const controller = new AuthController(authService);
  const authenticate = createAuthenticateAccessToken(authService);

  router.post(
    "/register",
    registerRateLimiter,
    validateRequest({ body: registerSchema }),
    asyncHandler(controller.register)
  );
  router.post(
    "/login",
    loginRateLimiter,
    validateRequest({ body: loginSchema }),
    asyncHandler(controller.login)
  );
  router.post(
    "/refresh",
    refreshRateLimiter,
    requireCsrfProtection,
    asyncHandler(controller.refresh)
  );
  router.post("/logout", requireCsrfProtection, asyncHandler(controller.logout));

  router.post("/logout-all", authenticate, asyncHandler(controller.logoutAll));
  router.get("/me", authenticate, asyncHandler(controller.me));
  router.patch(
    "/change-password",
    authenticate,
    changePasswordRateLimiter,
    validateRequest({ body: changePasswordSchema }),
    asyncHandler(controller.changePassword)
  );
  router.get("/sessions", authenticate, asyncHandler(controller.listSessions));
  router.delete(
    "/sessions/:id",
    authenticate,
    validateRequest({ params: sessionIdParamSchema }),
    asyncHandler(controller.revokeSession)
  );

  return router;
}

export const authRouter = createAuthRouter();
