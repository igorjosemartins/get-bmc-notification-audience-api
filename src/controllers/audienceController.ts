import {
  getAudienceByEvent,
  getAudienceByEventFilteredByOptOut,
  getAudienceByBrand,
  getEventAvailableDates,
} from "../services/audienceService.js";
import {
  Brand,
  AudienceByEventQuerystring,
  AudienceByBrandQuerystring,
  EventAvailableDatesQuerystring,
} from "../types/audience.js";

export async function getAudienceByEventController(query: AudienceByEventQuerystring) {
  const eventId = Number(query.eventId);
  const optOutEnabled = query.optOut === "true";

  if (!optOutEnabled) return await getAudienceByEvent(eventId);

  if (!query.brand || !query.startDate) {
    throw new Error("`brand` and `startDate` are required when `optOut` is true");
  }

  return await getAudienceByEventFilteredByOptOut(eventId, query.brand as Brand, query.startDate);
}

export async function getAudienceByBrandController(query: AudienceByBrandQuerystring) {
  const { brand, startDate, eventId } = query;

  const filters = {
    optOut: query.optOut === "true",
    eventUnsubscribers: query.eventUnsubscribers === "true",
  };

  if (filters.optOut && !startDate) {
    throw new Error("`startDate` is required when `optOut` is true");
  }

  if (filters.eventUnsubscribers && !eventId) {
    throw new Error("`eventId` is required when `eventUnsubscribers` is true");
  }

  return await getAudienceByBrand(brand as Brand, filters, startDate as string, Number(eventId));
}

export async function getEventAvailableDatesController(query: EventAvailableDatesQuerystring) {
  return await getEventAvailableDates(Number(query.eventId));
}
