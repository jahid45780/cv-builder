import type { Request, Response } from "express";
import { getValidatedParams, getValidatedQuery } from "../../middlewares/validate.middleware";
import { sendSuccess } from "../../utils/api-response";
import { CVTemplateService } from "./cv-template.service";
import type { ListTemplatesQuery } from "./cv-template.types";

export class CVTemplateController {
  constructor(private readonly service: CVTemplateService = new CVTemplateService()) {}

  list = async (_req: Request, res: Response): Promise<void> => {
    const query = getValidatedQuery<ListTemplatesQuery>(res);
    const { items, meta } = await this.service.listTemplates(query);
    sendSuccess(res, { message: "CV templates retrieved", data: items, meta });
  };

  categories = async (_req: Request, res: Response): Promise<void> => {
    const data = await this.service.listCategories();
    sendSuccess(res, { message: "CV template categories retrieved", data });
  };

  getByIdOrKey = async (_req: Request, res: Response): Promise<void> => {
    const { idOrKey } = getValidatedParams<{ idOrKey: string }>(res);
    const data = await this.service.getTemplateByIdOrKey(idOrKey);
    sendSuccess(res, { message: "CV template retrieved", data });
  };
}
