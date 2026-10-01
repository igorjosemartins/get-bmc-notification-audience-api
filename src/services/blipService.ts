import { getEventCounters } from "../clients/blipClient.js";
import { getAuthKeyByBrand, filterContactsInOptOutTracking, getDate, BLIP_BRANDS, BlipBrand } from "../helpers/blipHelper.js";
import { Brand } from "../types/audience.js";
import { Tracking } from "../types/blip.js";

const PAGE_SIZE = 500;

export async function getBlipOptOutPhones(brand: Brand) {
  const category = encodeURIComponent("Opt out Notificaciones Activas BMC");
  const authKey = getAuthKeyByBrand(brand);

  // Blip says "maximum allowed days is 186", but in practice it accepts endDate - startDate up to 187 days
  // (both dates inclusive) and rejects 188, so this is the longest window it allows
  const startDate = getDate(-187);
  const endDate = getDate();

  const trackings: Tracking[] = [];

  // Reads page by page until a page comes back incomplete
  for (let skip = 0; ; skip += PAGE_SIZE) {
    const { status, reason, resource } = await getEventCounters(authKey, category, startDate, endDate, skip, PAGE_SIZE);

    if (status != "success") throw new Error(reason ? `[${reason.code}]: ${reason.description}` : status);

    trackings.push(...resource.items);

    if (resource.items.length < PAGE_SIZE) break;
  }

  // A contact who opted out more than once has one tracking per opt-out; each phone is returned once,
  // in the order of its first tracking
  return [...new Set(filterContactsInOptOutTracking(trackings))];
}

// Opt-outs of every brand with an active Blip key, fetched in parallel: { Fiat: [...], Jeep: [...], ... }
export async function getAllBlipOptOutPhones() {
  const optOuts = await Promise.all(BLIP_BRANDS.map(async brand => [brand, await getBlipOptOutPhones(brand)] as const));

  return Object.fromEntries(optOuts) as Record<BlipBrand, string[]>;
}
