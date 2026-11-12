import type { FastifyInstance } from "fastify";
import {
  getAudienceController,
  getEventAvailableDatesController,
  postAudienceController,
} from "../controllers/audienceController.js";
import { AudienceResult } from "../types/audience.js";

// lanzamiento sends the report's UserIds (up to MAX_USER_IDS) and reenganche the convocatoria audience with the
// names (up to MAX_CONTACTS), both above Fastify's 1 MB default
const AUDIENCE_BODY_LIMIT = 20 * 1024 * 1024;

// Query params and bodies are validated by the controllers (see schemas/audienceSchemas.ts)
export async function audienceRoutes(app: FastifyInstance) {
  app.get("/audience", async (request, reply) => {
    return reply.send(toAudienceResponse(await getAudienceController(request.query)));
  });

  app.post("/audience", { bodyLimit: AUDIENCE_BODY_LIMIT }, async (request, reply) => {
    return reply.send(toAudienceResponse(await postAudienceController(request.body)));
  });

  app.get("/audience-available-dates", async (request, reply) => {
    const data = await getEventAvailableDatesController(request.query);

    return reply.send({ length: data.length, data });
  });
}

function toAudienceResponse<T>({ data, excluded }: AudienceResult<T>) {
  return {
    length: data.length,
    data,
    ...(excluded && {
      excluded: Object.fromEntries(
        Object.entries(excluded).map(([reason, contacts]) => [reason, { length: contacts.length, data: contacts }]),
      ),
    }),
  };
}
