import type { Request, Response } from "express";
import {
  getAuthenticatedUserId,
  getValidatedBody,
  getValidatedParams,
  getValidatedQuery,
} from "../../middlewares/validate.middleware";
import { sendSuccess } from "../../utils/api-response";
import { CareerService } from "./career.service";
import type {
  CreateGoalInput,
  CreateMilestoneInput,
  ListGoalsQuery,
  UpdateGoalInput,
  UpdateMilestoneInput,
} from "./career.types";

export class CareerController {
  constructor(private readonly service: CareerService = new CareerService()) {}

  listGoals = async (req: Request, res: Response): Promise<void> => {
    const userId = getAuthenticatedUserId(req);
    const query = getValidatedQuery<ListGoalsQuery>(res);
    const { items, meta } = await this.service.listGoals(userId, query);
    sendSuccess(res, { message: "Career goals retrieved", data: items, meta });
  };

  getGoal = async (req: Request, res: Response): Promise<void> => {
    const userId = getAuthenticatedUserId(req);
    const { id } = getValidatedParams<{ id: string }>(res);
    const data = await this.service.getGoal(userId, id);
    sendSuccess(res, { message: "Career goal retrieved", data });
  };

  createGoal = async (req: Request, res: Response): Promise<void> => {
    const userId = getAuthenticatedUserId(req);
    const body = getValidatedBody<CreateGoalInput>(res);
    const data = await this.service.createGoal(userId, body);
    sendSuccess(res, { statusCode: 201, message: "Career goal created", data });
  };

  updateGoal = async (req: Request, res: Response): Promise<void> => {
    const userId = getAuthenticatedUserId(req);
    const { id } = getValidatedParams<{ id: string }>(res);
    const body = getValidatedBody<UpdateGoalInput>(res);
    const data = await this.service.updateGoal(userId, id, body);
    sendSuccess(res, { message: "Career goal updated", data });
  };

  deleteGoal = async (req: Request, res: Response): Promise<void> => {
    const userId = getAuthenticatedUserId(req);
    const { id } = getValidatedParams<{ id: string }>(res);
    await this.service.deleteGoal(userId, id);
    sendSuccess(res, { message: "Career goal deleted", data: { id } });
  };

  listMilestones = async (req: Request, res: Response): Promise<void> => {
    const userId = getAuthenticatedUserId(req);
    const { goalId } = getValidatedParams<{ goalId: string }>(res);
    const data = await this.service.listMilestones(userId, goalId);
    sendSuccess(res, { message: "Career milestones retrieved", data });
  };

  createMilestone = async (req: Request, res: Response): Promise<void> => {
    const userId = getAuthenticatedUserId(req);
    const body = getValidatedBody<CreateMilestoneInput>(res);
    const data = await this.service.createMilestone(userId, body);
    sendSuccess(res, { statusCode: 201, message: "Career milestone created", data });
  };

  updateMilestone = async (req: Request, res: Response): Promise<void> => {
    const userId = getAuthenticatedUserId(req);
    const { id } = getValidatedParams<{ id: string }>(res);
    const body = getValidatedBody<UpdateMilestoneInput>(res);
    const data = await this.service.updateMilestone(userId, id, body);
    sendSuccess(res, { message: "Career milestone updated", data });
  };

  deleteMilestone = async (req: Request, res: Response): Promise<void> => {
    const userId = getAuthenticatedUserId(req);
    const { id } = getValidatedParams<{ id: string }>(res);
    await this.service.deleteMilestone(userId, id);
    sendSuccess(res, { message: "Career milestone deleted", data: { id } });
  };

  getProgress = async (req: Request, res: Response): Promise<void> => {
    const userId = getAuthenticatedUserId(req);
    const data = await this.service.getProgressSummary(userId);
    sendSuccess(res, { message: "Career progress summary retrieved", data });
  };
}
