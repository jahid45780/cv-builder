import type { Request, Response } from "express";
import {
  getAuthenticatedUserId,
  getValidatedBody,
  getValidatedParams,
  getValidatedQuery,
} from "../../middlewares/validate.middleware";
import { sendSuccess } from "../../utils/api-response";
import { JobApplicationService } from "./job-application.service";
import type {
  CreateJobApplicationInput,
  ListJobApplicationsQuery,
  UpdateJobApplicationInput,
  UpdateJobApplicationStatusInput,
} from "./job-application.types";

export class JobApplicationController {
  constructor(private readonly service: JobApplicationService = new JobApplicationService()) {}

  list = async (req: Request, res: Response): Promise<void> => {
    const userId = getAuthenticatedUserId(req);
    const query = getValidatedQuery<ListJobApplicationsQuery>(res);
    const { items, meta } = await this.service.listApplications(userId, query);
    sendSuccess(res, { message: "Job applications retrieved", data: items, meta });
  };

  getById = async (req: Request, res: Response): Promise<void> => {
    const userId = getAuthenticatedUserId(req);
    const { id } = getValidatedParams<{ id: string }>(res);
    const data = await this.service.getApplication(userId, id);
    sendSuccess(res, { message: "Job application retrieved", data });
  };

  create = async (req: Request, res: Response): Promise<void> => {
    const userId = getAuthenticatedUserId(req);
    const body = getValidatedBody<CreateJobApplicationInput>(res);
    const data = await this.service.createApplication(userId, body);
    sendSuccess(res, { statusCode: 201, message: "Job application created", data });
  };

  update = async (req: Request, res: Response): Promise<void> => {
    const userId = getAuthenticatedUserId(req);
    const { id } = getValidatedParams<{ id: string }>(res);
    const body = getValidatedBody<UpdateJobApplicationInput>(res);
    const data = await this.service.updateApplication(userId, id, body);
    sendSuccess(res, { message: "Job application updated", data });
  };

  updateStatus = async (req: Request, res: Response): Promise<void> => {
    const userId = getAuthenticatedUserId(req);
    const { id } = getValidatedParams<{ id: string }>(res);
    const body = getValidatedBody<UpdateJobApplicationStatusInput>(res);
    const data = await this.service.updateApplicationStatus(userId, id, body);
    sendSuccess(res, { message: "Job application status updated", data });
  };

  remove = async (req: Request, res: Response): Promise<void> => {
    const userId = getAuthenticatedUserId(req);
    const { id } = getValidatedParams<{ id: string }>(res);
    await this.service.deleteApplication(userId, id);
    sendSuccess(res, { message: "Job application deleted", data: { id } });
  };
}
