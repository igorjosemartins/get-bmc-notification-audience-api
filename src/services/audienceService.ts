import { getActiveReservations } from "../clients/stellantisClient.js";

export async function getAudience(eventId?: string) {
  return await getActiveReservations(eventId);
}