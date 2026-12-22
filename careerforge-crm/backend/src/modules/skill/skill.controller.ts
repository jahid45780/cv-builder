import type { Request, Response } from "express";
import {
  getAuthenticatedUserId,
  getValidatedBody,
  getValidatedParams,
  getValidatedQuery,
} from "../../middlewares/validate.middleware";
import { sendSuccess } from "../../utils/api-response";
import { SkillService } from "./skill.service";
import type { CreateSkillInput, ListSkillsQuery, UpdateSkillInput } from "./skill.types";

export class SkillController {
  constructor(private readonly service: SkillService = new SkillService()) {}

  list = async (req: Request, res: Response): Promise<void> => {
    const userId = getAuthenticatedUserId(req);
    const query = getValidatedQuery<ListSkillsQuery>(res);
    const data = await this.service.listSkills(userId, query);
    sendSuccess(res, { message: "Skills retrieved", data });
  };

  create = async (req: Request, res: Response): Promise<void> => {
    const userId = getAuthenticatedUserId(req);
    const body = getValidatedBody<CreateSkillInput>(res);
    const data = await this.service.createSkill(userId, body);
    sendSuccess(res, { statusCode: 201, message: "Skill created", data });
  };

  update = async (req: Request, res: Response): Promise<void> => {
    const userId = getAuthenticatedUserId(req);
    const { id } = getValidatedParams<{ id: string }>(res);
    const body = getValidatedBody<UpdateSkillInput>(res);
    const data = await this.service.updateSkill(userId, id, body);
    sendSuccess(res, { message: "Skill updated", data });
  };

  remove = async (req: Request, res: Response): Promise<void> => {
    const userId = getAuthenticatedUserId(req);
    const { id } = getValidatedParams<{ id: string }>(res);
    await this.service.deleteSkill(userId, id);
    sendSuccess(res, { message: "Skill deleted", data: { id } });
  };
}
