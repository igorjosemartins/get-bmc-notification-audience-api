import { config } from "../config.js";
import { createHttpClient } from "./httpClient.js";

export type ActiveReservation = {
  data: Reservation[]
};

type Reservation = {
  actividad_id: number;
  nombre: string;
  apellido: string;
  telefono: string;
  marca: string;
  localidad: string;
  provincia: string;
  fecha: string;
}

const client = createHttpClient({
  baseUrl: config.stellantis.baseUrl,
  headers: { Authorization: config.stellantis.authKey },
});

export async function getActiveReservations(eventId?: string): Promise<ActiveReservation> {
  return await client.post("/reservas/obtener-reservas-activas", (eventId) ? { actividad_id: eventId } : {});
}