import type { FastifyInstance } from "fastify";
import { getAudience } from "../services/audienceService.js";

export async function audienceRoutes(app: FastifyInstance) {
  app.get<{ Querystring: { eventId?: string } }>("/audience", async (request, reply) => {
    const { eventId } = request.query;
    const data = await getAudience(eventId);
    return reply.send(data);
  });
}
