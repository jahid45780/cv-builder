import { Router } from "express";
import { requireAuthenticatedUser } from "../../middlewares/auth-boundary.middleware";
import { validateRequest } from "../../middlewares/validate.middleware";
import { asyncHandler } from "../../utils/async-handler";
import { UserController } from "./user.controller";
import { updateUserAccountSchema, upsertUserProfileSchema } from "./user.validation";

const userRouter = Router();
const controller = new UserController();

userRouter.use(requireAuthenticatedUser);

userRouter.get("/me", asyncHandler(controller.getMe));
userRouter.patch(
  "/me",
  validateRequest({ body: updateUserAccountSchema }),
  asyncHandler(controller.updateMe)
);
userRouter.get("/profile", asyncHandler(controller.getProfile));
userRouter.put(
  "/profile",
  validateRequest({ body: upsertUserProfileSchema }),
  asyncHandler(controller.upsertProfile)
);

export { userRouter };
