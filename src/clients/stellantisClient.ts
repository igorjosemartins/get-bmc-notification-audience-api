import { config } from "../config.js";
import { createHttpClient } from "./httpClient.js";

const client = createHttpClient({
  baseUrl: config.stellantis.baseUrl,
  headers: { Authorization: config.stellantis.authKey },
});

export function getActiveReservations(eventId?: string) {
  return client.post("/reservas/obtener-reservas-activas", (eventId) ? { actividad_id: eventId } : {});
}