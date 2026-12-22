import { Router } from "express";
import { requireAuthenticatedUser } from "../../middlewares/auth-boundary.middleware";
import { validateRequest } from "../../middlewares/validate.middleware";
import { asyncHandler } from "../../utils/async-handler";
import { uuidParamSchema } from "../../utils/validation";
import { InterviewController } from "./interview.controller";
import {
  createInterviewSchema,
  listInterviewsQuerySchema,
  updateInterviewSchema,
} from "./interview.validation";

const interviewRouter = Router();
const controller = new InterviewController();

interviewRouter.use(requireAuthenticatedUser);

interviewRouter.get(
  "/",
  validateRequest({ query: listInterviewsQuerySchema }),
  asyncHandler(controller.list)
);
interviewRouter.post(
  "/",
  validateRequest({ body: createInterviewSchema }),
  asyncHandler(controller.create)
);
interviewRouter.get(
  "/:id",
  validateRequest({ params: uuidParamSchema }),
  asyncHandler(controller.getById)
);
interviewRouter.patch(
  "/:id",
  validateRequest({ params: uuidParamSchema, body: updateInterviewSchema }),
  asyncHandler(controller.update)
);
interviewRouter.delete(
  "/:id",
  validateRequest({ params: uuidParamSchema }),
  asyncHandler(controller.remove)
);

export { interviewRouter };
