import type { FastifyInstance } from "fastify";
import { getAudience } from "../services/audienceService.js";

type AudienceQuerystring = {
  eventId?: string;
  brand?: string;
  startDate?: string;
  optOut?: string;
};

export async function audienceRoutes(app: FastifyInstance) {
  app.get<{ Querystring: AudienceQuerystring }>("/audience", async (request, reply) => {
    const { eventId, brand, startDate, optOut } = request.query;
    
    const optOutEnabled = (optOut === "true");

    const data = await getAudience({ eventId, brand, startDate, optOut: optOutEnabled });
    
    return reply.send(data);
  });
}
