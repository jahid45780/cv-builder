import type { Request, Response } from "express";
import { getAuthenticatedUserId, getValidatedQuery } from "../../middlewares/validate.middleware";
import { sendSuccess } from "../../utils/api-response";
import { AnalyticsService } from "./analytics.service";

export class AnalyticsController {
  constructor(private readonly service: AnalyticsService = new AnalyticsService()) {}

  overview = async (req: Request, res: Response): Promise<void> => {
    const userId = getAuthenticatedUserId(req);
    const data = await this.service.getOverview(userId);
    sendSuccess(res, { message: "Overview analytics retrieved", data });
  };

  cvs = async (req: Request, res: Response): Promise<void> => {
    const userId = getAuthenticatedUserId(req);
    const data = await this.service.getCVAnalytics(userId);
    sendSuccess(res, { message: "CV analytics retrieved", data });
  };

  applications = async (req: Request, res: Response): Promise<void> => {
    const userId = getAuthenticatedUserId(req);
    const query = getValidatedQuery<{ days?: number }>(res);
    const data = await this.service.getApplicationAnalytics(userId, query?.days);
    sendSuccess(res, { message: "Application analytics retrieved", data });
  };

  interviews = async (req: Request, res: Response): Promise<void> => {
    const userId = getAuthenticatedUserId(req);
    const data = await this.service.getInterviewAnalytics(userId);
    sendSuccess(res, { message: "Interview analytics retrieved", data });
  };

  career = async (req: Request, res: Response): Promise<void> => {
    const userId = getAuthenticatedUserId(req);
    const data = await this.service.getCareerAnalytics(userId);
    sendSuccess(res, { message: "Career analytics retrieved", data });
  };
}
