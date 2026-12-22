import { Router } from "express";
import { requireAuthenticatedUser } from "../../middlewares/auth-boundary.middleware";
import { validateRequest } from "../../middlewares/validate.middleware";
import { asyncHandler } from "../../utils/async-handler";
import { uuidParamSchema } from "../../utils/validation";
import { CareerController } from "./career.controller";
import {
  createGoalSchema,
  createMilestoneSchema,
  goalIdParamSchema,
  listGoalsQuerySchema,
  updateGoalSchema,
  updateMilestoneSchema,
} from "./career.validation";

const careerRouter = Router();
const controller = new CareerController();

careerRouter.use(requireAuthenticatedUser);

careerRouter.get("/progress", asyncHandler(controller.getProgress));

careerRouter.get(
  "/goals",
  validateRequest({ query: listGoalsQuerySchema }),
  asyncHandler(controller.listGoals)
);
careerRouter.post(
  "/goals",
  validateRequest({ body: createGoalSchema }),
  asyncHandler(controller.createGoal)
);
careerRouter.get(
  "/goals/:id",
  validateRequest({ params: uuidParamSchema }),
  asyncHandler(controller.getGoal)
);
careerRouter.patch(
  "/goals/:id",
  validateRequest({ params: uuidParamSchema, body: updateGoalSchema }),
  asyncHandler(controller.updateGoal)
);
careerRouter.delete(
  "/goals/:id",
  validateRequest({ params: uuidParamSchema }),
  asyncHandler(controller.deleteGoal)
);
careerRouter.get(
  "/goals/:goalId/milestones",
  validateRequest({ params: goalIdParamSchema }),
  asyncHandler(controller.listMilestones)
);

careerRouter.post(
  "/milestones",
  validateRequest({ body: createMilestoneSchema }),
  asyncHandler(controller.createMilestone)
);
careerRouter.patch(
  "/milestones/:id",
  validateRequest({ params: uuidParamSchema, body: updateMilestoneSchema }),
  asyncHandler(controller.updateMilestone)
);
careerRouter.delete(
  "/milestones/:id",
  validateRequest({ params: uuidParamSchema }),
  asyncHandler(controller.deleteMilestone)
);

export { careerRouter };
