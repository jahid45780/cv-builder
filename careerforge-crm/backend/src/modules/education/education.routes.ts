import { Router } from "express";
import { requireAuthenticatedUser } from "../../middlewares/auth-boundary.middleware";
import { validateRequest } from "../../middlewares/validate.middleware";
import { asyncHandler } from "../../utils/async-handler";
import { uuidParamSchema } from "../../utils/validation";
import { EducationController } from "./education.controller";
import { createEducationSchema, updateEducationSchema } from "./education.validation";

const educationRouter = Router();
const controller = new EducationController();

educationRouter.use(requireAuthenticatedUser);

educationRouter.get("/", asyncHandler(controller.list));
educationRouter.post(
  "/",
  validateRequest({ body: createEducationSchema }),
  asyncHandler(controller.create)
);
educationRouter.patch(
  "/:id",
  validateRequest({ params: uuidParamSchema, body: updateEducationSchema }),
  asyncHandler(controller.update)
);
educationRouter.delete(
  "/:id",
  validateRequest({ params: uuidParamSchema }),
  asyncHandler(controller.remove)
);

export { educationRouter };
