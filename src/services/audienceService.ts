import { getEventSubscribers, getClubMembers } from "../clients/stellantisClient.js";
import { formatAudience, formatDate, normalizeToUpperCase } from "../helpers/stellantisHelper.js";
import { getOptOutPhones } from "./optOutService.js";
import { getPhoneFromUserId } from "../helpers/blipHelper.js";
import { toAudiencePhone } from "../helpers/redirectLinkHelper.js";
import { getRedirectLinkClickPhones } from "./redirectLinkService.js";
import { AudienceResult, Brand, FormattedAudienceContact, InputContact, PhoneContact } from "../types/audience.js";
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
  const [audience, optOutPhones] = await Promise.all([getAudienceByEvent(eventId, isoDate), getOptOutPhoneSet(brand)]);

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
    getOptOutPhoneSet(brand),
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
  const optOutPhones = await getOptOutPhoneSet(brand);

  const phones = new Set(userIds.map(getPhoneFromUserId).filter(phone => phone !== null));
  const [data, optOut] = partitionByPhones([...phones].map(phone => ({ phone })), optOutPhones);

  return { data, excluded: { optOut } };
}

// reenganche: from the convocatoria audience sent by the front, those who clicked the redirect link, minus the
// event subscribers on the date. No opt-out filter: the convocatoria already removed them.
// Excluded: `subscribed` and `notInBase` (clicked, but not in the audience sent, e.g. got the link forwarded outside
// the notification; only the phone, there is no name). Contacts of the audience with an invalid or repeated phone,
// or who didn't click, are silently discarded
export async function getReengagementAudience(
  eventId: number,
  isoDate: IsoDateString,
  hashId: string,
  contacts: InputContact[],
): Promise<AudienceResult<FormattedAudienceContact>> {
  const [clickedPhones, subscriberPhones] = await Promise.all([
    getRedirectLinkClickPhones(hashId),
    getEventSubscribersPhones(eventId, isoDate),
  ]);

  const audience = new Map<string, FormattedAudienceContact>();

  contacts.forEach(({ name, phone }) => {
    const formattedPhone = toAudiencePhone(phone);

    if (formattedPhone && clickedPhones.has(formattedPhone) && !audience.has(formattedPhone)) {
      audience.set(formattedPhone, { name: name.trim(), phone: formattedPhone });
    }
  });

  const [data, subscribed] = partitionByPhones([...audience.values()], subscriberPhones);

  const basePhones = new Set(contacts.map(({ phone }) => toAudiencePhone(phone)));
  const notInBase = [...clickedPhones].filter(phone => !basePhones.has(phone)).map(phone => ({ phone }));

  return { data, excluded: { subscribed, notInBase } };
}

// Splits the audience into [contacts kept, contacts whose phone is in `phones`]
function partitionByPhones<T extends PhoneContact>(audience: T[], phones: Set<string>) {
  const kept: T[] = [];
  const removed: T[] = [];

  audience.forEach(contact => (phones.has(contact.phone) ? removed : kept).push(contact));

  return [kept, removed] as const;
}

async function getOptOutPhoneSet(brand: Brand) {
  return new Set(await getOptOutPhones(brand));
}

async function getEventSubscribersPhones(eventId: number, isoDate: IsoDateString) {
  const subscribers = await getAudienceByEvent(eventId, isoDate);

  return new Set(subscribers.map(({ phone }) => phone));
}