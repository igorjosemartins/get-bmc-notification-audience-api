import Fastify from "fastify";
import cors from "@fastify/cors";
import { audienceRoutes } from "./routes/audience.js";
import { authRoutes } from "./routes/auth.js";
import { optOutRoutes } from "./routes/optOut.js";
import { logger, truncateBody } from "./logger.js";
import { config } from "./config.js";
import { authenticate } from "./hooks/auth.js";

export function buildApp() {
  const app = Fastify({ loggerInstance: logger, trustProxy: config.trustProxyHops || false });

  if (config.auth.devBypassEmail) logger.warn(`Login disabled (AUTH_DEV_BYPASS_EMAIL): every request runs as '${config.auth.devBypassEmail}'`);
  if (config.auth.password) logger.info(`Password login enabled for '@${config.auth.password.emailDomain}' emails`);
  if (!config.google.clientId) logger.info("Google login disabled (GOOGLE_CLIENT_ID is empty)");

  // POST requests send JSON, so the browser sends a preflight OPTIONS with Content-Type first.
  // Retry-After (429 of POST /auth/login) must be exposed for the front to read it
  app.register(cors, {
    origin: config.corsOrigins,
    methods: ["GET", "POST"],
    allowedHeaders: ["Authorization", "Content-Type"],
    exposedHeaders: ["Retry-After"],
  });

  // Response bodies contain contacts' personal data, so they are only logged with LOG_LEVEL=debug.
  // The login response (a session token) is never logged
  app.addHook("onSend", async (request, _, payload) => {
    if (logger.isLevelEnabled("debug") && request.routeOptions.url !== "/auth/login") {
      request.log.debug({ responseBody: truncateBody(payload) }, "response body");
    }

    return payload;
  });

  app.get("/health", async () => ({ status: "ok" }));

  app.register(authRoutes);

  // Routes registered here require a login (Google or password); the hook runs after CORS, so 401/403 still carry CORS headers
  app.register(async protectedRoutes => {
    protectedRoutes.addHook("onRequest", authenticate);
    protectedRoutes.register(audienceRoutes);
    protectedRoutes.register(optOutRoutes);
  });

  return app;
}
