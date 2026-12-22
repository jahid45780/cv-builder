import type { Request, Response } from "express";
import {
  getAuthenticatedUserId,
  getValidatedBody,
  getValidatedParams,
  getValidatedQuery,
} from "../../middlewares/validate.middleware";
import { sendSuccess } from "../../utils/api-response";
import { CVService } from "./cv.service";
import type {
  CreateCVInput,
  CreateCVSectionInput,
  ListCVsQuery,
  ReorderCVSectionsInput,
  UpdateCVInput,
  UpdateCVSectionInput,
} from "./cv.types";

export class CVController {
  constructor(private readonly service: CVService = new CVService()) {}

  list = async (req: Request, res: Response): Promise<void> => {
    const userId = getAuthenticatedUserId(req);
    const query = getValidatedQuery<ListCVsQuery>(res);
    const { items, meta } = await this.service.listCVs(userId, query);
    sendSuccess(res, { message: "CVs retrieved", data: items, meta });
  };

  getById = async (req: Request, res: Response): Promise<void> => {
    const userId = getAuthenticatedUserId(req);
    const { id } = getValidatedParams<{ id: string }>(res);
    const data = await this.service.getCVById(userId, id);
    sendSuccess(res, { message: "CV retrieved", data });
  };

  create = async (req: Request, res: Response): Promise<void> => {
    const userId = getAuthenticatedUserId(req);
    const body = getValidatedBody<CreateCVInput>(res);
    const data = await this.service.createCV(userId, body);
    sendSuccess(res, { statusCode: 201, message: "CV created", data });
  };

  update = async (req: Request, res: Response): Promise<void> => {
    const userId = getAuthenticatedUserId(req);
    const { id } = getValidatedParams<{ id: string }>(res);
    const body = getValidatedBody<UpdateCVInput>(res);
    const data = await this.service.updateCV(userId, id, body);
    sendSuccess(res, { message: "CV updated", data });
  };

  selectTemplate = async (req: Request, res: Response): Promise<void> => {
    const userId = getAuthenticatedUserId(req);
    const { id } = getValidatedParams<{ id: string }>(res);
    const { templateId } = getValidatedBody<{ templateId: string }>(res);
    const data = await this.service.selectTemplate(userId, id, templateId);
    sendSuccess(res, { message: "CV template updated", data });
  };

  duplicate = async (req: Request, res: Response): Promise<void> => {
    const userId = getAuthenticatedUserId(req);
    const { id } = getValidatedParams<{ id: string }>(res);
    const data = await this.service.duplicateCV(userId, id);
    sendSuccess(res, { statusCode: 201, message: "CV duplicated", data });
  };

  remove = async (req: Request, res: Response): Promise<void> => {
    const userId = getAuthenticatedUserId(req);
    const { id } = getValidatedParams<{ id: string }>(res);
    await this.service.deleteCV(userId, id);
    sendSuccess(res, { message: "CV deleted", data: { id } });
  };

  addSection = async (req: Request, res: Response): Promise<void> => {
    const userId = getAuthenticatedUserId(req);
    const { id } = getValidatedParams<{ id: string }>(res);
    const body = getValidatedBody<CreateCVSectionInput>(res);
    const data = await this.service.addSection(userId, id, body);
    sendSuccess(res, { statusCode: 201, message: "CV section added", data });
  };

  updateSection = async (req: Request, res: Response): Promise<void> => {
    const userId = getAuthenticatedUserId(req);
    const { id, sectionId } = getValidatedParams<{ id: string; sectionId: string }>(res);
    const body = getValidatedBody<UpdateCVSectionInput>(res);
    const data = await this.service.updateSection(userId, id, sectionId, body);
    sendSuccess(res, { message: "CV section updated", data });
  };

  deleteSection = async (req: Request, res: Response): Promise<void> => {
    const userId = getAuthenticatedUserId(req);
    const { id, sectionId } = getValidatedParams<{ id: string; sectionId: string }>(res);
    await this.service.deleteSection(userId, id, sectionId);
    sendSuccess(res, { message: "CV section deleted", data: { id: sectionId } });
  };

  reorderSections = async (req: Request, res: Response): Promise<void> => {
    const userId = getAuthenticatedUserId(req);
    const { id } = getValidatedParams<{ id: string }>(res);
    const body = getValidatedBody<ReorderCVSectionsInput>(res);
    const data = await this.service.reorderSections(userId, id, body);
    sendSuccess(res, { message: "CV sections reordered", data });
  };
}
