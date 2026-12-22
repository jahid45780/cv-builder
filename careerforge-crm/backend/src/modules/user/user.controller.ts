import type { Request, Response } from "express";
import { getAuthenticatedUserId, getValidatedBody } from "../../middlewares/validate.middleware";
import { sendSuccess } from "../../utils/api-response";
import { UserService } from "./user.service";
import type { UpdateUserAccountInput, UpsertUserProfileInput } from "./user.types";

export class UserController {
  constructor(private readonly service: UserService = new UserService()) {}

  getMe = async (req: Request, res: Response): Promise<void> => {
    const userId = getAuthenticatedUserId(req);
    const data = await this.service.getAccount(userId);
    sendSuccess(res, { message: "User account retrieved", data });
  };

  updateMe = async (req: Request, res: Response): Promise<void> => {
    const userId = getAuthenticatedUserId(req);
    const body = getValidatedBody<UpdateUserAccountInput>(res);
    const data = await this.service.updateAccount(userId, body);
    sendSuccess(res, { message: "User account updated", data });
  };

  getProfile = async (req: Request, res: Response): Promise<void> => {
    const userId = getAuthenticatedUserId(req);
    const data = await this.service.getProfile(userId);
    sendSuccess(res, { message: "User profile retrieved", data });
  };

  upsertProfile = async (req: Request, res: Response): Promise<void> => {
    const userId = getAuthenticatedUserId(req);
    const body = getValidatedBody<UpsertUserProfileInput>(res);
    const data = await this.service.upsertProfile(userId, body);
    sendSuccess(res, { message: "User profile saved", data });
  };
}
