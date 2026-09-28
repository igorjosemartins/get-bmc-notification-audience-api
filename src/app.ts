import Fastify from "fastify";
import { audienceRoutes } from "./routes/audience.js";
import { logger, truncateBody } from "./logger.js";

export function buildApp() {
  const app = Fastify({ loggerInstance: logger });

  // Response bodies contain contacts' personal data, so they are only logged with LOG_LEVEL=debug
  app.addHook("onSend", async (request, reply, payload) => {
    if (logger.isLevelEnabled("debug")) request.log.debug({ responseBody: truncateBody(payload) }, "response body");

    return payload;
  });

  app.get("/health", async () => ({ status: "ok" }));
  app.register(audienceRoutes);

  return app;
}
