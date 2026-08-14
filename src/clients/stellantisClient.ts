import { config } from "../config.js";
import { createHttpClient } from "./httpClient.js";
import { StellantisData } from "../types/stellantis.js";

const client = createHttpClient({
  baseUrl: config.stellantis.baseUrl,
  headers: { Authorization: config.stellantis.authKey },
});

export async function getEventSubscribers(eventId: number): Promise<StellantisData> {
  return await client.post("/reservas/obtener-reservas-activas", { actividad_id: eventId });
}

export async function getBrandSubscribers(): Promise<StellantisData> {
  return await client.post("/fidelizados/listado");
}