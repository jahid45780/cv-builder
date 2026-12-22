import type { Request, Response } from "express";
import {
  getAuthenticatedUserId,
  getValidatedBody,
  getValidatedParams,
} from "../../middlewares/validate.middleware";
import { sendSuccess } from "../../utils/api-response";
import { clearRefreshCookie, readRefreshCookie, setRefreshCookie } from "./auth.middleware";
import { AuthService } from "./auth.service";
import type {
  ChangePasswordInput,
  LoginInput,
  RegisterInput,
  RequestClientMeta,
} from "./auth.types";

function getClientMeta(req: Request): RequestClientMeta {
  const userAgent =
    typeof req.headers["user-agent"] === "string" ? req.headers["user-agent"].slice(0, 500) : null;
  const ipAddress = typeof req.ip === "string" ? req.ip.slice(0, 64) : null;
  return { userAgent, ipAddress };
}

export class AuthController {
  constructor(private readonly service: AuthService = new AuthService()) {}

  register = async (_req: Request, res: Response): Promise<void> => {
    const body = getValidatedBody<RegisterInput>(res);
    const user = await this.service.register(body);
    sendSuccess(res, {
      statusCode: 201,
      message: "Account created successfully",
      data: { user },
    });
  };

  login = async (req: Request, res: Response): Promise<void> => {
    const body = getValidatedBody<LoginInput>(res);
    const result = await this.service.login(body, getClientMeta(req));
    setRefreshCookie(res, result.refreshToken, result.refreshExpiresAt);
    sendSuccess(res, {
      message: "Login successful",
      data: {
        accessToken: result.accessToken,
        tokenType: "Bearer",
        expiresIn: result.expiresIn,
        user: result.user,
      },
    });
  };

  refresh = async (req: Request, res: Response): Promise<void> => {
    const rawToken = readRefreshCookie(req);
    try {
      const result = await this.service.refresh(rawToken, getClientMeta(req));
      setRefreshCookie(res, result.refreshToken, result.refreshExpiresAt);
      sendSuccess(res, {
        message: "Token refreshed",
        data: {
          accessToken: result.accessToken,
          tokenType: "Bearer",
          expiresIn: result.expiresIn,
        },
      });
    } catch (error) {
      clearRefreshCookie(res);
      throw error;
    }
  };

  logout = async (req: Request, res: Response): Promise<void> => {
    const rawToken = readRefreshCookie(req);
    await this.service.logout(rawToken);
    clearRefreshCookie(res);
    sendSuccess(res, {
      message: "Logged out successfully",
      data: { loggedOut: true },
    });
  };

  logoutAll = async (req: Request, res: Response): Promise<void> => {
    const userId = getAuthenticatedUserId(req);
    await this.service.logoutAll(userId);
    clearRefreshCookie(res);
    sendSuccess(res, {
      message: "Logged out from all sessions",
      data: { loggedOutAll: true },
    });
  };

  me = async (req: Request, res: Response): Promise<void> => {
    const userId = getAuthenticatedUserId(req);
    const user = await this.service.getCurrentUser(userId);
    sendSuccess(res, {
      message: "Authenticated user retrieved",
      data: user,
    });
  };

  changePassword = async (req: Request, res: Response): Promise<void> => {
    const userId = getAuthenticatedUserId(req);
    const body = getValidatedBody<ChangePasswordInput>(res);
    await this.service.changePassword(userId, body);
    clearRefreshCookie(res);
    sendSuccess(res, {
      message: "Password changed successfully. Please sign in again.",
      data: { passwordChanged: true },
    });
  };

  listSessions = async (req: Request, res: Response): Promise<void> => {
    const userId = getAuthenticatedUserId(req);
    const sessions = await this.service.listSessions(userId, readRefreshCookie(req));
    sendSuccess(res, {
      message: "Active sessions retrieved",
      data: sessions,
    });
  };

  revokeSession = async (req: Request, res: Response): Promise<void> => {
    const userId = getAuthenticatedUserId(req);
    const { id } = getValidatedParams<{ id: string }>(res);
    await this.service.revokeSession(userId, id);
    sendSuccess(res, {
      message: "Session revoked",
      data: { id },
    });
  };
}
