import { Router } from "express";
import { requireAuthenticatedUser } from "../../middlewares/auth-boundary.middleware";
import { validateRequest } from "../../middlewares/validate.middleware";
import { asyncHandler } from "../../utils/async-handler";
import { AnalyticsController } from "./analytics.controller";
import { analyticsQuerySchema } from "./analytics.validation";

const analyticsRouter = Router();
const controller = new AnalyticsController();

analyticsRouter.use(requireAuthenticatedUser);

analyticsRouter.get("/overview", asyncHandler(controller.overview));
analyticsRouter.get("/cvs", asyncHandler(controller.cvs));
analyticsRouter.get(
  "/applications",
  validateRequest({ query: analyticsQuerySchema }),
  asyncHandler(controller.applications)
);
analyticsRouter.get("/interviews", asyncHandler(controller.interviews));
analyticsRouter.get("/career", asyncHandler(controller.career));

export { analyticsRouter };
