import { Router } from "express";
import { requireAuthenticatedUser } from "../../middlewares/auth-boundary.middleware";
import { validateRequest } from "../../middlewares/validate.middleware";
import { asyncHandler } from "../../utils/async-handler";
import { uuidParamSchema } from "../../utils/validation";
import { SavedJobController } from "./saved-job.controller";
import {
  createSavedJobSchema,
  listSavedJobsQuerySchema,
  updateSavedJobSchema,
} from "./saved-job.validation";

const savedJobRouter = Router();
const controller = new SavedJobController();

savedJobRouter.use(requireAuthenticatedUser);

savedJobRouter.get(
  "/",
  validateRequest({ query: listSavedJobsQuerySchema }),
  asyncHandler(controller.list)
);
savedJobRouter.post(
  "/",
  validateRequest({ body: createSavedJobSchema }),
  asyncHandler(controller.create)
);
savedJobRouter.get(
  "/:id",
  validateRequest({ params: uuidParamSchema }),
  asyncHandler(controller.getById)
);
savedJobRouter.patch(
  "/:id",
  validateRequest({ params: uuidParamSchema, body: updateSavedJobSchema }),
  asyncHandler(controller.update)
);
savedJobRouter.delete(
  "/:id",
  validateRequest({ params: uuidParamSchema }),
  asyncHandler(controller.remove)
);

export { savedJobRouter };
