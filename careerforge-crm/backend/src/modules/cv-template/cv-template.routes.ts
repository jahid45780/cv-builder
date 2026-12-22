import { Router } from "express";
import { validateRequest } from "../../middlewares/validate.middleware";
import { asyncHandler } from "../../utils/async-handler";
import { CVTemplateController } from "./cv-template.controller";
import { listTemplatesQuerySchema, templateIdentifierParamSchema } from "./cv-template.validation";

const cvTemplateRouter = Router();
const controller = new CVTemplateController();

// Public non-PII catalog of active system CV templates
cvTemplateRouter.get(
  "/",
  validateRequest({ query: listTemplatesQuerySchema }),
  asyncHandler(controller.list)
);
cvTemplateRouter.get("/categories", asyncHandler(controller.categories));
cvTemplateRouter.get(
  "/:idOrKey",
  validateRequest({ params: templateIdentifierParamSchema }),
  asyncHandler(controller.getByIdOrKey)
);

export { cvTemplateRouter };
