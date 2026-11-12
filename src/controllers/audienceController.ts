import {
  getAudienceByEvent,
  getAudienceByEventFilteredByOptOut,
  getAudienceByBrand,
  getEventAvailableDates,
  getAudienceFromUserIds,
  getReengagementAudience,
} from "../services/audienceService.js";
import { AudienceResult, FormattedAudienceContact, PhoneContact } from "../types/audience.js";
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

export async function postAudienceController(
  rawBody: unknown,
): Promise<AudienceResult<PhoneContact> | AudienceResult<FormattedAudienceContact>> {
  const body = parseBody(audienceBodySchema, rawBody);

  switch (body.notificationType) {
    case "lanzamiento":
      return await getAudienceFromUserIds(body.userIds, body.brand);
    case "reenganche":
      return await getReengagementAudience(body.eventId, body.isoDate, body.hashId, body.contacts);
  }
}

export async function getEventAvailableDatesController(rawQuery: unknown) {
  const { eventId } = parseQuery(eventAvailableDatesQuerySchema, rawQuery);

  return await getEventAvailableDates(eventId);
}
