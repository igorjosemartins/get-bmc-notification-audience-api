import type { FastifyInstance } from "fastify";
import {
  getAllBlipOptOutController,
  getAllOptOutController,
  getBlipOptOutController,
  getOptOutController,
  postOptOutMigrationController,
} from "../controllers/optOutController.js";

// Query params are validated by the controllers (see schemas/optOutSchemas.ts).
// /opt-out* follows the current opt-out source (the opt-out API); /opt-out/blip* always reads the Blip tracking
export async function optOutRoutes(app: FastifyInstance) {
  app.get("/opt-out", async (request, reply) => {
    const data = await getOptOutController(request.query);

    return reply.send({ length: data.length, data });
  });

  app.get("/opt-out/all", async (_, reply) => {
    return reply.send(toAllBrandsResponse(await getAllOptOutController()));
  });

  app.get("/opt-out/blip", async (request, reply) => {
    const data = await getBlipOptOutController(request.query);

    return reply.send({ length: data.length, data });
  });

  app.get("/opt-out/blip/all", async (_, reply) => {
    return reply.send(toAllBrandsResponse(await getAllBlipOptOutController()));
  });

  // POST (not GET) because it writes to the opt-out API; no body, only the optional ?brand=
  app.post("/opt-out/migrate", async (request, reply) => {
    const data = await postOptOutMigrationController(request.query, request.log);

    return reply.send({ length: Object.keys(data).length, data });
  });
}

// { Fiat: [...], ... } -> { length: <brands>, data: { Fiat: { length, data }, ... } }, the same shape per brand as /opt-out
function toAllBrandsResponse(optOuts: Record<string, string[]>) {
  const data = Object.fromEntries(
    Object.entries(optOuts).map(([brand, phones]) => [brand, { length: phones.length, data: phones }]),
  );

  return { length: Object.keys(data).length, data };
}
