import { Router } from "express";
import { requireAuthenticatedUser } from "../../middlewares/auth-boundary.middleware";
import { validateRequest } from "../../middlewares/validate.middleware";
import { asyncHandler } from "../../utils/async-handler";
import { uuidParamSchema } from "../../utils/validation";
import { ExperienceController } from "./experience.controller";
import { createExperienceSchema, updateExperienceSchema } from "./experience.validation";

const experienceRouter = Router();
const controller = new ExperienceController();

experienceRouter.use(requireAuthenticatedUser);

experienceRouter.get("/", asyncHandler(controller.list));
experienceRouter.post(
  "/",
  validateRequest({ body: createExperienceSchema }),
  asyncHandler(controller.create)
);
experienceRouter.patch(
  "/:id",
  validateRequest({ params: uuidParamSchema, body: updateExperienceSchema }),
  asyncHandler(controller.update)
);
experienceRouter.delete(
  "/:id",
  validateRequest({ params: uuidParamSchema }),
  asyncHandler(controller.remove)
);

export { experienceRouter };
