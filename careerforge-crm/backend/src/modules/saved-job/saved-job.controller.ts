import type { Request, Response } from "express";
import {
  getAuthenticatedUserId,
  getValidatedBody,
  getValidatedParams,
  getValidatedQuery,
} from "../../middlewares/validate.middleware";
import { sendSuccess } from "../../utils/api-response";
import { SavedJobService } from "./saved-job.service";
import type {
  CreateSavedJobInput,
  ListSavedJobsQuery,
  UpdateSavedJobInput,
} from "./saved-job.types";

export class SavedJobController {
  constructor(private readonly service: SavedJobService = new SavedJobService()) {}

  list = async (req: Request, res: Response): Promise<void> => {
    const userId = getAuthenticatedUserId(req);
    const query = getValidatedQuery<ListSavedJobsQuery>(res);
    const { items, meta } = await this.service.listSavedJobs(userId, query);
    sendSuccess(res, { message: "Saved jobs retrieved", data: items, meta });
  };

  getById = async (req: Request, res: Response): Promise<void> => {
    const userId = getAuthenticatedUserId(req);
    const { id } = getValidatedParams<{ id: string }>(res);
    const data = await this.service.getSavedJob(userId, id);
    sendSuccess(res, { message: "Saved job retrieved", data });
  };

  create = async (req: Request, res: Response): Promise<void> => {
    const userId = getAuthenticatedUserId(req);
    const body = getValidatedBody<CreateSavedJobInput>(res);
    const data = await this.service.createSavedJob(userId, body);
    sendSuccess(res, { statusCode: 201, message: "Saved job created", data });
  };

  update = async (req: Request, res: Response): Promise<void> => {
    const userId = getAuthenticatedUserId(req);
    const { id } = getValidatedParams<{ id: string }>(res);
    const body = getValidatedBody<UpdateSavedJobInput>(res);
    const data = await this.service.updateSavedJob(userId, id, body);
    sendSuccess(res, { message: "Saved job updated", data });
  };

  remove = async (req: Request, res: Response): Promise<void> => {
    const userId = getAuthenticatedUserId(req);
    const { id } = getValidatedParams<{ id: string }>(res);
    await this.service.deleteSavedJob(userId, id);
    sendSuccess(res, { message: "Saved job deleted", data: { id } });
  };
}
