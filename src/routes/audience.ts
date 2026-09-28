import type { FastifyInstance } from "fastify";
import {
  getAudienceController,
  getEventAvailableDatesController,
} from "../controllers/audienceController.js";
import {
  AudienceQueryString,
  EventAvailableDatesQuerystring,
} from "../types/audience.js";

export async function audienceRoutes(app: FastifyInstance) {
  app.get<{ Querystring: AudienceQueryString }>("/audience", {
    schema: {
      querystring: {
        type: "object",
        properties: {
          provinces: {
            type: "array", items: { type: "string" }
          }
        }
      }
    }
  }, async (request, reply) => {
    const data = await getAudienceController(request.query);

    return reply.send({ length: data.length, data });
  });

  app.get<{ Querystring: EventAvailableDatesQuerystring }>("/audience-available-dates", async (request, reply) => {
    const data = await getEventAvailableDatesController(request.query);

    return reply.send({ length: data.length, data });
  });
}
