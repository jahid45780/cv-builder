import type { Request, Response } from "express";
import {
  getAuthenticatedUserId,
  getValidatedBody,
  getValidatedParams,
  getValidatedQuery,
} from "../../middlewares/validate.middleware";
import { sendSuccess } from "../../utils/api-response";
import { CompanyService } from "./company.service";
import type { CreateCompanyInput, ListCompaniesQuery, UpdateCompanyInput } from "./company.types";

export class CompanyController {
  constructor(private readonly service: CompanyService = new CompanyService()) {}

  list = async (req: Request, res: Response): Promise<void> => {
    const userId = getAuthenticatedUserId(req);
    const query = getValidatedQuery<ListCompaniesQuery>(res);
    const { items, meta } = await this.service.listCompanies(userId, query);
    sendSuccess(res, { message: "Companies retrieved", data: items, meta });
  };

  getById = async (req: Request, res: Response): Promise<void> => {
    const userId = getAuthenticatedUserId(req);
    const { id } = getValidatedParams<{ id: string }>(res);
    const data = await this.service.getCompany(userId, id);
    sendSuccess(res, { message: "Company retrieved", data });
  };

  create = async (req: Request, res: Response): Promise<void> => {
    const userId = getAuthenticatedUserId(req);
    const body = getValidatedBody<CreateCompanyInput>(res);
    const data = await this.service.createCompany(userId, body);
    sendSuccess(res, { statusCode: 201, message: "Company created", data });
  };

  update = async (req: Request, res: Response): Promise<void> => {
    const userId = getAuthenticatedUserId(req);
    const { id } = getValidatedParams<{ id: string }>(res);
    const body = getValidatedBody<UpdateCompanyInput>(res);
    const data = await this.service.updateCompany(userId, id, body);
    sendSuccess(res, { message: "Company updated", data });
  };

  remove = async (req: Request, res: Response): Promise<void> => {
    const userId = getAuthenticatedUserId(req);
    const { id } = getValidatedParams<{ id: string }>(res);
    await this.service.deleteCompany(userId, id);
    sendSuccess(res, { message: "Company deleted", data: { id } });
  };
}
