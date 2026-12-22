import { Router } from "express";
import { requireAuthenticatedUser } from "../../middlewares/auth-boundary.middleware";
import { validateRequest } from "../../middlewares/validate.middleware";
import { asyncHandler } from "../../utils/async-handler";
import { uuidParamSchema } from "../../utils/validation";
import { CVController } from "./cv.controller";
import {
  createCVSchema,
  createCVSectionSchema,
  cvSectionParamsSchema,
  listCVsQuerySchema,
  reorderCVSectionsSchema,
  selectCVTemplateSchema,
  updateCVSchema,
  updateCVSectionSchema,
} from "./cv.validation";

const cvRouter = Router();
const controller = new CVController();

cvRouter.use(requireAuthenticatedUser);

cvRouter.get("/", validateRequest({ query: listCVsQuerySchema }), asyncHandler(controller.list));
cvRouter.post("/", validateRequest({ body: createCVSchema }), asyncHandler(controller.create));
cvRouter.get(
  "/:id",
  validateRequest({ params: uuidParamSchema }),
  asyncHandler(controller.getById)
);
cvRouter.patch(
  "/:id",
  validateRequest({ params: uuidParamSchema, body: updateCVSchema }),
  asyncHandler(controller.update)
);
cvRouter.delete(
  "/:id",
  validateRequest({ params: uuidParamSchema }),
  asyncHandler(controller.remove)
);
cvRouter.post(
  "/:id/duplicate",
  validateRequest({ params: uuidParamSchema }),
  asyncHandler(controller.duplicate)
);
cvRouter.patch(
  "/:id/template",
  validateRequest({ params: uuidParamSchema, body: selectCVTemplateSchema }),
  asyncHandler(controller.selectTemplate)
);
cvRouter.post(
  "/:id/sections",
  validateRequest({ params: uuidParamSchema, body: createCVSectionSchema }),
  asyncHandler(controller.addSection)
);
cvRouter.patch(
  "/:id/sections/reorder",
  validateRequest({ params: uuidParamSchema, body: reorderCVSectionsSchema }),
  asyncHandler(controller.reorderSections)
);
cvRouter.patch(
  "/:id/sections/:sectionId",
  validateRequest({ params: cvSectionParamsSchema, body: updateCVSectionSchema }),
  asyncHandler(controller.updateSection)
);
cvRouter.delete(
  "/:id/sections/:sectionId",
  validateRequest({ params: cvSectionParamsSchema }),
  asyncHandler(controller.deleteSection)
);

export { cvRouter };
