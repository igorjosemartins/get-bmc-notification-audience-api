import Fastify from "fastify";
import { audienceRoutes } from "./routes/audience.js";

export function buildApp() {
  const app = Fastify({ logger: true });

  app.get("/health", async () => ({ status: "ok" }));
  app.register(audienceRoutes);

  return app;
}
