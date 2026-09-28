import {
  getAudienceByEvent,
  getAudienceByEventFilteredByOptOut,
  getAudienceByBrand,
  getEventAvailableDates,
} from "../services/audienceService.js";
import { audienceQuerySchema, eventAvailableDatesQuerySchema, parseQuery } from "../schemas/audienceSchemas.js";

export async function getAudienceController(rawQuery: unknown) {
  const query = parseQuery(audienceQuerySchema, rawQuery);

  switch (query.notificationType) {
    case "confirmacion":
      return await getAudienceByEvent(query.eventId, query.isoDate);
    case "beneficio":
      return await getAudienceByEventFilteredByOptOut(query.eventId, query.isoDate, query.brand);
    case "convocatoria":
      return await getAudienceByBrand(query.eventId, query.isoDate, query.brand, query.provinces);
  }
}

export async function getEventAvailableDatesController(rawQuery: unknown) {
  const { eventId } = parseQuery(eventAvailableDatesQuerySchema, rawQuery);

  return await getEventAvailableDates(eventId);
}
