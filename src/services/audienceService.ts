import { getEventSubscribers, getClubMembers } from "../clients/stellantisClient.js";
import { formatAudience, formatDate, normalizeToUpperCase } from "../helpers/stellantisHelper.js";
import { getOptOutContacts } from "./blipService.js";
import { getPhoneFromUserId } from "../helpers/blipHelper.js";
import { AudienceResult, Brand, PhoneContact } from "../types/audience.js";
import { IsoDateString } from "../types/stellantis.js";

export async function getEventAvailableDates(eventId: number) {
  const { data } = await getEventSubscribers(eventId);

  const uniqueDates = [...new Set(data.map(event => event.fecha).filter(Boolean))].sort();

  return uniqueDates.map(fecha => ({ isoDate: fecha, formattedDate: formatDate(fecha) }));
}

export async function getAudienceByEvent(eventId: number, isoDate: IsoDateString) {
  const { data } = await getEventSubscribers(eventId);

  const date = new Date(isoDate).getTime();

  return formatAudience(data.filter(({ fecha }) => new Date(fecha).getTime() === date));
}

export async function getAudienceByEventFilteredByOptOut(eventId: number, isoDate: IsoDateString, brand: Brand) {
  const [audience, optOutPhones] = await Promise.all([getAudienceByEvent(eventId, isoDate), getOptOutPhones(brand)]);

  const [data, optOut] = partitionByPhones(audience, optOutPhones);

  return { data, excluded: { optOut } };
}

export async function getAudienceByBrand(eventId: number, isoDate: IsoDateString, brand: Brand, provinces?: string[]) {
  const { data: clubMembers } = await getClubMembers();
  const normalizedBrand = normalizeToUpperCase(brand);
  const normalizedPronvices = provinces ? provinces.map(normalizeToUpperCase) : null;

  const filteredData = clubMembers.filter(contact => {
    const contactBrand = normalizeToUpperCase(contact.marca);
    const contactProvince = normalizeToUpperCase(contact.provincia);

    return (normalizedBrand == contactBrand && (!normalizedPronvices || normalizedPronvices.includes(contactProvince)));
  });

  const [optOutPhones, subscriberPhones] = await Promise.all([
    getOptOutPhones(brand),
    getEventSubscribersPhones(eventId, isoDate),
  ]);

  // Opt-out is checked first, so a subscriber in opt-out is excluded only as `optOut`
  const [notOptedOut, optOut] = partitionByPhones(formatAudience(filteredData), optOutPhones);
  const [data, subscribed] = partitionByPhones(notOptedOut, subscriberPhones);

  return { data, excluded: { optOut, subscribed } };
}

// lanzamiento: the audience comes from the report's UserId column. Invalid UserIds (e.g. empty) and
// repeated phones are silently discarded; only the opt-outs are returned as excluded
export async function getAudienceFromUserIds(userIds: string[], brand: Brand): Promise<AudienceResult<PhoneContact>> {
  const optOutPhones = await getOptOutPhones(brand);

  const phones = new Set(userIds.map(getPhoneFromUserId).filter(phone => phone !== null));
  const [data, optOut] = partitionByPhones([...phones].map(phone => ({ phone })), optOutPhones);

  return { data, excluded: { optOut } };
}

// Splits the audience into [contacts kept, contacts whose phone is in `phones`]
function partitionByPhones<T extends PhoneContact>(audience: T[], phones: Set<string>) {
  const kept: T[] = [];
  const removed: T[] = [];

  audience.forEach(contact => (phones.has(contact.phone) ? removed : kept).push(contact));

  return [kept, removed] as const;
}

async function getOptOutPhones(brand: Brand) {
  const optOutContacts = await getOptOutContacts(brand);

  return new Set(optOutContacts);
}

async function getEventSubscribersPhones(eventId: number, isoDate: IsoDateString) {
  const subscribers = await getAudienceByEvent(eventId, isoDate);

  return new Set(subscribers.map(({ phone }) => phone));
}