import { Router } from "express";
import { requireAuthenticatedUser } from "../../middlewares/auth-boundary.middleware";
import { validateRequest } from "../../middlewares/validate.middleware";
import { asyncHandler } from "../../utils/async-handler";
import { uuidParamSchema } from "../../utils/validation";
import { CompanyController } from "./company.controller";
import {
  createCompanySchema,
  listCompaniesQuerySchema,
  updateCompanySchema,
} from "./company.validation";

const companyRouter = Router();
const controller = new CompanyController();

companyRouter.use(requireAuthenticatedUser);

companyRouter.get(
  "/",
  validateRequest({ query: listCompaniesQuerySchema }),
  asyncHandler(controller.list)
);
companyRouter.post(
  "/",
  validateRequest({ body: createCompanySchema }),
  asyncHandler(controller.create)
);
companyRouter.get(
  "/:id",
  validateRequest({ params: uuidParamSchema }),
  asyncHandler(controller.getById)
);
companyRouter.patch(
  "/:id",
  validateRequest({ params: uuidParamSchema, body: updateCompanySchema }),
  asyncHandler(controller.update)
);
companyRouter.delete(
  "/:id",
  validateRequest({ params: uuidParamSchema }),
  asyncHandler(controller.remove)
);

export { companyRouter };
