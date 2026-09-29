import {
  getAudienceByEvent,
  getAudienceByEventFilteredByOptOut,
  getAudienceByBrand,
  getEventAvailableDates,
  getAudienceFromUserIds,
} from "../services/audienceService.js";
import { AudienceResult, PhoneContact } from "../types/audience.js";
import {
  audienceBodySchema,
  audienceQuerySchema,
  eventAvailableDatesQuerySchema,
  parseBody,
  parseQuery,
} from "../schemas/audienceSchemas.js";

export async function getAudienceController(rawQuery: unknown): Promise<AudienceResult> {
  const query = parseQuery(audienceQuerySchema, rawQuery);

  switch (query.notificationType) {
    case "confirmacion":
      return { data: await getAudienceByEvent(query.eventId, query.isoDate) };
    case "beneficio":
      return await getAudienceByEventFilteredByOptOut(query.eventId, query.isoDate, query.brand);
    case "convocatoria":
      return await getAudienceByBrand(query.eventId, query.isoDate, query.brand, query.provinces);
  }
}

export async function postAudienceController(rawBody: unknown): Promise<AudienceResult<PhoneContact>> {
  const body = parseBody(audienceBodySchema, rawBody);

  switch (body.notificationType) {
    case "lanzamiento":
      return await getAudienceFromUserIds(body.userIds, body.brand);
  }
}

export async function getEventAvailableDatesController(rawQuery: unknown) {
  const { eventId } = parseQuery(eventAvailableDatesQuerySchema, rawQuery);

  return await getEventAvailableDates(eventId);
}
