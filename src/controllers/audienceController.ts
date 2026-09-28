import {
  getAudienceByEvent,
  getAudienceByEventFilteredByOptOut,
  getAudienceByBrand,
  getEventAvailableDates,
} from "../services/audienceService.js";
import { normalizeToUpperCase } from "../helpers/stellantisHelper.js";
import {
  BRANDS,
  Brand,
  NotificationTypes,
  EventAvailableDatesQuerystring,
  AudienceQueryString,
} from "../types/audience.js";

// Fastify uses `statusCode` and `code` to build the error response:
// { statusCode: 400, code: "INVALID_QUERY_PARAMS", error: "Bad Request", message: "..." }
class BadRequestError extends Error {
  statusCode = 400;
  code = "INVALID_QUERY_PARAMS";
}

const handlers = {
  confirmacion: getConfirmacionAudienceController,
  beneficio: getBeneficioAudienceController,
  convocatoria: getConvocatoriaAudienceController
};

const requiredParams: Record<NotificationTypes, (keyof AudienceQueryString)[]> = {
  confirmacion: ["eventId"],
  beneficio: ["eventId", "brand"],
  convocatoria: ["eventId", "brand"],
};

export async function getAudienceController(query: AudienceQueryString) {
  const { notificationType } = query;

  if (!notificationType) throw new BadRequestError("Query param 'notificationType' is mandatory.");

  if (!Object.hasOwn(handlers, notificationType)) {
    throw new BadRequestError(`Invalid notificationType '${notificationType}'. Expected: ${Object.keys(handlers).map(t => `'${t}'`).join(", ")}.`);
  }

  validateQuery(query, requiredParams[notificationType]);

  return await handlers[notificationType]({ ...query, brand: findBrand(query.brand) });
}

async function getConfirmacionAudienceController(query: AudienceQueryString) {
  return await getAudienceByEvent(Number(query.eventId));
}

async function getBeneficioAudienceController(query: AudienceQueryString) {
  return await getAudienceByEventFilteredByOptOut(Number(query.eventId), query.brand as Brand);
}

async function getConvocatoriaAudienceController(query: AudienceQueryString) {
  return await getAudienceByBrand(Number(query.eventId), query.brand as Brand, query.provinces);
}

export async function getEventAvailableDatesController(query: EventAvailableDatesQuerystring) {
  validateQuery(query, ["eventId"]);

  return await getEventAvailableDates(Number(query.eventId));
}

function validateQuery<T extends object>(query: T, required: (keyof T)[]) {
  const missing = required.filter(param => query[param] === undefined || query[param] === "");

  if (missing.length) {
    throw new BadRequestError(`Missing mandatory query params: ${missing.map(p => `'${String(p)}'`).join(", ")}.`);
  }

  const { eventId } = query as { eventId?: string };

  if (eventId !== undefined && !/^\d+$/.test(eventId)) {
    throw new BadRequestError(`Query param 'eventId' must be a positive integer. Received: '${eventId}'.`);
  }

  const { brand } = query as { brand?: string };

  // Only validated for notification types that use it (e.g. ignored on 'confirmacion')
  if (required.includes("brand" as keyof T) && !findBrand(brand)) {
    throw new BadRequestError(`Invalid brand '${brand}'. Expected: ${BRANDS.map(b => `'${b}'`).join(", ")}.`);
  }
}

// Case and accent insensitive match, returning the canonical name (e.g. "citroen" -> "Citroën")
function findBrand(value?: string): Brand | undefined {
  if (value === undefined) return undefined;

  return BRANDS.find(brand => normalizeToUpperCase(brand) === normalizeToUpperCase(value));
}
