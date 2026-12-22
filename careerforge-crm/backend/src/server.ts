import { createServer } from "http";
import { createApp } from "./app";
import { checkDatabaseConnection, disconnectDatabase } from "./config/database";
import { env } from "./config/env";
import { logger } from "./config/logger";
import { createAuthContextMiddleware } from "./modules/auth";

async function bootstrap() {
  const app = createApp({
    authContextMiddleware: createAuthContextMiddleware(),
  });
  const server = createServer(app);

  if (env.hasEphemeralJwtSecrets && !env.isProduction) {
    logger.warn(
      "JWT secrets are unset; generated ephemeral development keys in memory for this process."
    );
  }

  const dbHealth = await checkDatabaseConnection();
  if (dbHealth.connected) {
    logger.info(dbHealth.message);
  } else {
    logger.warn({ status: dbHealth.status }, dbHealth.message);
  }

  server.listen(env.PORT, () => {
    logger.info(`CareerForge CRM API listening on http://localhost:${env.PORT}`);
  });

  const shutdown = (signal: string) => {
    logger.info({ signal }, "Shutting down server gracefully...");
    server.close(async () => {
      await disconnectDatabase();
      logger.info("HTTP server closed.");
      process.exit(0);
    });
  };

  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
}

bootstrap().catch((error) => {
  logger.error({ err: error }, "Failed to start CareerForge CRM API server");
  process.exit(1);
});
