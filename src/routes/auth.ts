import type { FastifyInstance } from "fastify";
import { postLoginController } from "../controllers/authController.js";
import { TooManyRequestsError } from "../helpers/httpErrors.js";

// Public route (no login required). The body is validated by the controller (see schemas/authSchemas.ts)
export async function authRoutes(app: FastifyInstance) {
  app.post("/auth/login", async (request, reply) => {
    try {
      return reply.send(await postLoginController(request.body, request.ip, request.log));
    } catch (error) {
      if (error instanceof TooManyRequestsError) reply.header("Retry-After", String(error.retryAfterSeconds));

      throw error;
    }
  });
}
