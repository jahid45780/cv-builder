import type { Request, Response } from "express";
import {
  getAuthenticatedUserId,
  getValidatedBody,
  getValidatedParams,
} from "../../middlewares/validate.middleware";
import { sendSuccess } from "../../utils/api-response";
import { ExperienceService } from "./experience.service";
import type { CreateExperienceInput, UpdateExperienceInput } from "./experience.types";

export class ExperienceController {
  constructor(private readonly service: ExperienceService = new ExperienceService()) {}

  list = async (req: Request, res: Response): Promise<void> => {
    const userId = getAuthenticatedUserId(req);
    const data = await this.service.listExperiences(userId);
    sendSuccess(res, { message: "Work experiences retrieved", data });
  };

  create = async (req: Request, res: Response): Promise<void> => {
    const userId = getAuthenticatedUserId(req);
    const body = getValidatedBody<CreateExperienceInput>(res);
    const data = await this.service.createExperience(userId, body);
    sendSuccess(res, { statusCode: 201, message: "Work experience created", data });
  };

  update = async (req: Request, res: Response): Promise<void> => {
    const userId = getAuthenticatedUserId(req);
    const { id } = getValidatedParams<{ id: string }>(res);
    const body = getValidatedBody<UpdateExperienceInput>(res);
    const data = await this.service.updateExperience(userId, id, body);
    sendSuccess(res, { message: "Work experience updated", data });
  };

  remove = async (req: Request, res: Response): Promise<void> => {
    const userId = getAuthenticatedUserId(req);
    const { id } = getValidatedParams<{ id: string }>(res);
    await this.service.deleteExperience(userId, id);
    sendSuccess(res, { message: "Work experience deleted", data: { id } });
  };
}
