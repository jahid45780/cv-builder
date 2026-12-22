import { Router } from "express";
import { requireAuthenticatedUser } from "../../middlewares/auth-boundary.middleware";
import { validateRequest } from "../../middlewares/validate.middleware";
import { asyncHandler } from "../../utils/async-handler";
import { uuidParamSchema } from "../../utils/validation";
import { SkillController } from "./skill.controller";
import { createSkillSchema, listSkillsQuerySchema, updateSkillSchema } from "./skill.validation";

const skillRouter = Router();
const controller = new SkillController();

skillRouter.use(requireAuthenticatedUser);

skillRouter.get(
  "/",
  validateRequest({ query: listSkillsQuerySchema }),
  asyncHandler(controller.list)
);
skillRouter.post(
  "/",
  validateRequest({ body: createSkillSchema }),
  asyncHandler(controller.create)
);
skillRouter.patch(
  "/:id",
  validateRequest({ params: uuidParamSchema, body: updateSkillSchema }),
  asyncHandler(controller.update)
);
skillRouter.delete(
  "/:id",
  validateRequest({ params: uuidParamSchema }),
  asyncHandler(controller.remove)
);

export { skillRouter };
