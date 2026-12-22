import { Router } from "express";
import { requireAuthenticatedUser } from "../../middlewares/auth-boundary.middleware";
import { validateRequest } from "../../middlewares/validate.middleware";
import { asyncHandler } from "../../utils/async-handler";
import { uuidParamSchema } from "../../utils/validation";
import { JobApplicationController } from "./job-application.controller";
import {
  createJobApplicationSchema,
  listJobApplicationsQuerySchema,
  updateJobApplicationSchema,
  updateJobApplicationStatusSchema,
} from "./job-application.validation";

const jobApplicationRouter = Router();
const controller = new JobApplicationController();

jobApplicationRouter.use(requireAuthenticatedUser);

jobApplicationRouter.get(
  "/",
  validateRequest({ query: listJobApplicationsQuerySchema }),
  asyncHandler(controller.list)
);
jobApplicationRouter.post(
  "/",
  validateRequest({ body: createJobApplicationSchema }),
  asyncHandler(controller.create)
);
jobApplicationRouter.get(
  "/:id",
  validateRequest({ params: uuidParamSchema }),
  asyncHandler(controller.getById)
);
jobApplicationRouter.patch(
  "/:id",
  validateRequest({ params: uuidParamSchema, body: updateJobApplicationSchema }),
  asyncHandler(controller.update)
);
jobApplicationRouter.patch(
  "/:id/status",
  validateRequest({ params: uuidParamSchema, body: updateJobApplicationStatusSchema }),
  asyncHandler(controller.updateStatus)
);
jobApplicationRouter.delete(
  "/:id",
  validateRequest({ params: uuidParamSchema }),
  asyncHandler(controller.remove)
);

export { jobApplicationRouter };
