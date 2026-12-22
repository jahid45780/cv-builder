import type { Request, Response } from "express";
import {
  getAuthenticatedUserId,
  getValidatedBody,
  getValidatedParams,
} from "../../middlewares/validate.middleware";
import { sendSuccess } from "../../utils/api-response";
import { EducationService } from "./education.service";
import type { CreateEducationInput, UpdateEducationInput } from "./education.types";

export class EducationController {
  constructor(private readonly service: EducationService = new EducationService()) {}

  list = async (req: Request, res: Response): Promise<void> => {
    const userId = getAuthenticatedUserId(req);
    const data = await this.service.listEducation(userId);
    sendSuccess(res, { message: "Education records retrieved", data });
  };

  create = async (req: Request, res: Response): Promise<void> => {
    const userId = getAuthenticatedUserId(req);
    const body = getValidatedBody<CreateEducationInput>(res);
    const data = await this.service.createEducation(userId, body);
    sendSuccess(res, { statusCode: 201, message: "Education record created", data });
  };

  update = async (req: Request, res: Response): Promise<void> => {
    const userId = getAuthenticatedUserId(req);
    const { id } = getValidatedParams<{ id: string }>(res);
    const body = getValidatedBody<UpdateEducationInput>(res);
    const data = await this.service.updateEducation(userId, id, body);
    sendSuccess(res, { message: "Education record updated", data });
  };

  remove = async (req: Request, res: Response): Promise<void> => {
    const userId = getAuthenticatedUserId(req);
    const { id } = getValidatedParams<{ id: string }>(res);
    await this.service.deleteEducation(userId, id);
    sendSuccess(res, { message: "Education record deleted", data: { id } });
  };
}
