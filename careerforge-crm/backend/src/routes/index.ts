import { Router, type NextFunction, type Request, type Response } from "express";
import { checkDatabaseConnection } from "../config/database";
import { analyticsRouter } from "../modules/analytics";
import { authRouter } from "../modules/auth";
import { careerRouter } from "../modules/career";
import { companyRouter } from "../modules/company";
import { cvRouter } from "../modules/cv";
import { cvTemplateRouter } from "../modules/cv-template";
import { educationRouter } from "../modules/education";
import { experienceRouter } from "../modules/experience";
import { interviewRouter } from "../modules/interview";
import { jobApplicationRouter } from "../modules/job-application";
import { savedJobRouter } from "../modules/saved-job";
import { skillRouter } from "../modules/skill";
import { userRouter } from "../modules/user";

const apiRouter = Router();

/**
 * GET /api/v1/health
 * Reports application liveness separately from actual PostgreSQL connectivity.
 */
apiRouter.get("/health", async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const database = await checkDatabaseConnection();

    res.status(200).json({
      success: true,
      message: "CareerForge CRM API is running",
      data: {
        status: "healthy",
        database,
      },
      meta: null,
    });
  } catch (error) {
    next(error);
  }
});

apiRouter.use("/auth", authRouter);
apiRouter.use("/users", userRouter);
apiRouter.use("/cv-templates", cvTemplateRouter);
apiRouter.use("/cvs", cvRouter);
apiRouter.use("/career", careerRouter);
apiRouter.use("/job-applications", jobApplicationRouter);
apiRouter.use("/saved-jobs", savedJobRouter);
apiRouter.use("/companies", companyRouter);
apiRouter.use("/interviews", interviewRouter);
apiRouter.use("/skills", skillRouter);
apiRouter.use("/education", educationRouter);
apiRouter.use("/experiences", experienceRouter);
apiRouter.use("/analytics", analyticsRouter);

export { apiRouter };
