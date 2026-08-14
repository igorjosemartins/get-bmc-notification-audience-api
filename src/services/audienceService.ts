import { getEventSubscribers, getBrandSubscribers } from "../clients/stellantisClient.js";
import { formatAudience, formatDate, normalizeToUpperCase } from "../helpers/stellantisHelper.js";
import { getOptOutContacts } from "./blipService.js";
import { Brand, AudienceFilters, FormattedAudienceContact } from "../types/audience.js";

/*
  FUNCTIONS:
    - get audience by event id ✅
    - get audience by brand ✅
    - get available events dates ❌

  FILTERS:
    - opt-out (remover quem aparece na tracking) ✅
    - subscribers (remover quem aparece na lista pelo ID do evento) ✅
*/

export async function getEventAvailableDates(eventId: number) {
  const { data } = await getEventSubscribers(eventId);

  const dates = data
    .filter(event => event.fecha)
    .sort()
    .map(event => ({ isoDate: event.fecha, formattedDate: formatDate(event.fecha) }));

  return [...new Set(dates)];
}

export async function getAudienceByEvent(eventId: number) {
  const { data } = await getEventSubscribers(eventId);

  return formatAudience(data);
}

export async function getAudienceByEventFilteredByOptOut(eventId: number, brand: Brand, startDate: string) {
  const audience = await getAudienceByEvent(eventId);
  
  return await filterAudienceByOptOut(audience, brand, startDate);
}

export async function getAudienceByBrand(brand: Brand, filters: AudienceFilters, startDate: string, eventId: number) {
  // const DEFAULT_PRONVICES = ["MENDOZA", "SAN LUIS", "SAN JUAN"].map(normalizeToUpperCase);

  const { data } = await getBrandSubscribers();
  const normalizedBrand = normalizeToUpperCase(brand);

  const filteredData = data.filter(contact => {
    const contactBrand = normalizeToUpperCase(contact.marca);
    // const contactProvince = normalizeToUpperCase(contact.provincia);

    return (
      normalizedBrand == contactBrand
      // && DEFAULT_PRONVICES.includes(contactProvince)
    );
  });

  let audience = formatAudience(filteredData);

  if (filters.optOut) audience = await filterAudienceByOptOut(audience, brand, startDate);
  if (filters.eventUnsubscribers) audience = await filterAudienceByEventUnsubscribers(audience, eventId);

  return audience;
}

async function filterAudienceByOptOut(audience: FormattedAudienceContact[], brand: Brand, startDate: string) {
  const optOutContacts = await getOptOutContacts(brand, startDate);

  if (optOutContacts.length == 0) throw new Error(`Opt-Out tracking returned 0 contacts in date '${startDate}' for brand '${brand}'`);

  return audience.filter(({ phone }) => !optOutContacts.includes(phone));
}

async function filterAudienceByEventUnsubscribers(audience: FormattedAudienceContact[], eventId: number) {
  const subscribers = await getAudienceByEvent(eventId);

  const subscribersPhones = subscribers.map(({ phone }) => phone);

  return audience.filter(contact => !subscribersPhones.includes(contact.phone));
}