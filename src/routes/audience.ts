import type { FastifyInstance } from "fastify";
import {
  getAudienceByEventController,
  getAudienceByBrandController,
  getEventAvailableDatesController,
} from "../controllers/audienceController.js";
import {
  AudienceByEventQuerystring,
  AudienceByBrandQuerystring,
  EventAvailableDatesQuerystring,
} from "../types/audience.js";

export async function audienceRoutes(app: FastifyInstance) {
  app.get<{ Querystring: AudienceByEventQuerystring }>("/audience-by-event", async (request, reply) => {
    const data = await getAudienceByEventController(request.query);

    return reply.send(data);
  });

  app.get<{ Querystring: AudienceByBrandQuerystring }>("/audience-by-brand", async (request, reply) => {
    const data = await getAudienceByBrandController(request.query);

    return reply.send(data);
  });

  app.get<{ Querystring: EventAvailableDatesQuerystring }>("/audience-available-dates", async (request, reply) => {
    const data = await getEventAvailableDatesController(request.query);

    return reply.send(data);
  });
}
