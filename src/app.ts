import Fastify from "fastify";
import cors from "@fastify/cors";
import { audienceRoutes } from "./routes/audience.js";
import { optOutRoutes } from "./routes/optOut.js";
import { logger, truncateBody } from "./logger.js";
import { config } from "./config.js";
import { googleAuth } from "./hooks/googleAuth.js";

export function buildApp() {
  const app = Fastify({ loggerInstance: logger });

  if (config.auth.devBypassEmail) logger.warn(`Google login disabled (AUTH_DEV_BYPASS_EMAIL): every request runs as '${config.auth.devBypassEmail}'`);

  // POST /audience (lanzamiento) sends JSON, so the browser sends a preflight OPTIONS with Content-Type first
  app.register(cors, { origin: config.corsOrigins, methods: ["GET", "POST"], allowedHeaders: ["Authorization", "Content-Type"] });

  // Response bodies contain contacts' personal data, so they are only logged with LOG_LEVEL=debug
  app.addHook("onSend", async (request, _, payload) => {
    if (logger.isLevelEnabled("debug")) request.log.debug({ responseBody: truncateBody(payload) }, "response body");

    return payload;
  });

  app.get("/health", async () => ({ status: "ok" }));

  // Routes registered here require a Google login; the hook runs after CORS, so 401/403 still carry CORS headers
  app.register(async protectedRoutes => {
    protectedRoutes.addHook("onRequest", googleAuth);
    protectedRoutes.register(audienceRoutes);
    protectedRoutes.register(optOutRoutes);
  });

  return app;
}
