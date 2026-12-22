import cors from "cors";
import express, { type RequestHandler } from "express";
import rateLimit from "express-rate-limit";
import helmet from "helmet";
import pinoHttp from "pino-http";
import swaggerUi from "swagger-ui-express";
import { env } from "./config/env";
import { logger } from "./config/logger";
import { openApiSpec } from "./docs/openapi";
import { errorMiddleware } from "./middlewares/error.middleware";
import { notFoundMiddleware } from "./middlewares/not-found.middleware";
import { requestContextMiddleware } from "./middlewares/request-context.middleware";
import { apiRouter } from "./routes";

export interface AppOptions {
  /**
   * Middleware that attaches server-verified `req.authUser`.
   * `server.ts` injects the real JWT `createAuthContextMiddleware()` for live traffic.
   */
  authContextMiddleware?: RequestHandler;
  /**
   * Overrides env.ENABLE_SWAGGER when instantiating the app (e.g. for automated tests).
   */
  enableSwagger?: boolean;
}

export function createApp(options: AppOptions = {}) {
  const app = express();
  const swaggerEnabled = options.enableSwagger ?? env.ENABLE_SWAGGER;

  app.disable("x-powered-by");
  if (env.isProduction) {
    app.set("trust proxy", 1);
  }
  app.use(helmet());
  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || origin === env.CLIENT_URL) {
          callback(null, true);
          return;
        }
        callback(null, false);
      },
      credentials: true,
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
      allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With", "X-Request-Id"],
      exposedHeaders: ["X-Request-Id"],
    })
  );

  app.use(
    "/api",
    rateLimit({
      windowMs: 15 * 60 * 1000,
      max: 100,
      standardHeaders: true,
      legacyHeaders: false,
      message: {
        success: false,
        error: {
          code: "RATE_LIMITED",
          message: "Too many requests, please try again later.",
        },
      },
    })
  );

  app.use(express.json({ limit: "1mb" }));
  app.use(express.urlencoded({ extended: true, limit: "1mb" }));
  app.use(requestContextMiddleware);
  app.use(pinoHttp({ logger }));

  if (swaggerEnabled) {
    app.get("/api/docs.json", (_req, res) => {
      res.status(200).json(openApiSpec);
    });
    app.use(
      "/api/docs",
      swaggerUi.serve,
      swaggerUi.setup(openApiSpec, {
        customSiteTitle: "CareerForge CRM API Docs",
        swaggerOptions: {
          persistAuthorization: false,
        },
      })
    );
  }

  if (options.authContextMiddleware) {
    app.use("/api/v1", options.authContextMiddleware);
  }

  app.use("/api/v1", apiRouter);

  app.use(notFoundMiddleware);
  app.use(errorMiddleware);

  return app;
}
