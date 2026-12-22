import type { Request, Response } from "express";
import {
  getAuthenticatedUserId,
  getValidatedBody,
  getValidatedParams,
  getValidatedQuery,
} from "../../middlewares/validate.middleware";
import { sendSuccess } from "../../utils/api-response";
import { InterviewService } from "./interview.service";
import type {
  CreateInterviewInput,
  ListInterviewsQuery,
  UpdateInterviewInput,
} from "./interview.types";

export class InterviewController {
  constructor(private readonly service: InterviewService = new InterviewService()) {}

  list = async (req: Request, res: Response): Promise<void> => {
    const userId = getAuthenticatedUserId(req);
    const query = getValidatedQuery<ListInterviewsQuery>(res);
    const { items, meta } = await this.service.listInterviews(userId, query);
    sendSuccess(res, { message: "Interviews retrieved", data: items, meta });
  };

  getById = async (req: Request, res: Response): Promise<void> => {
    const userId = getAuthenticatedUserId(req);
    const { id } = getValidatedParams<{ id: string }>(res);
    const data = await this.service.getInterview(userId, id);
    sendSuccess(res, { message: "Interview retrieved", data });
  };

  create = async (req: Request, res: Response): Promise<void> => {
    const userId = getAuthenticatedUserId(req);
    const body = getValidatedBody<CreateInterviewInput>(res);
    const data = await this.service.createInterview(userId, body);
    sendSuccess(res, { statusCode: 201, message: "Interview created", data });
  };

  update = async (req: Request, res: Response): Promise<void> => {
    const userId = getAuthenticatedUserId(req);
    const { id } = getValidatedParams<{ id: string }>(res);
    const body = getValidatedBody<UpdateInterviewInput>(res);
    const data = await this.service.updateInterview(userId, id, body);
    sendSuccess(res, { message: "Interview updated", data });
  };

  remove = async (req: Request, res: Response): Promise<void> => {
    const userId = getAuthenticatedUserId(req);
    const { id } = getValidatedParams<{ id: string }>(res);
    await this.service.deleteInterview(userId, id);
    sendSuccess(res, { message: "Interview deleted", data: { id } });
  };
}
