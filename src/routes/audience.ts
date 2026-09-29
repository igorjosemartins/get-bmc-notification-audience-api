import type { FastifyInstance } from "fastify";
import {
  getAudienceController,
  getEventAvailableDatesController,
} from "../controllers/audienceController.js";

// Query params are validated by the controllers (see schemas/audienceSchemas.ts)
export async function audienceRoutes(app: FastifyInstance) {
  app.get("/audience", async (request, reply) => {
    const { data, optOuts, subscribers } = await getAudienceController(request.query);

    return reply.send({
      length: data.length,
      data,
      ...(optOuts && { optOuts: { length: optOuts.length, data: optOuts } }),
      ...(subscribers && { subscribers: { length: subscribers.length, data: subscribers } }),
    });
  });

  app.get("/audience-available-dates", async (request, reply) => {
    const data = await getEventAvailableDatesController(request.query);

    return reply.send({ length: data.length, data });
  });
}
