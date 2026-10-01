import { getEventCounters } from "../clients/blipClient.js";
import { getAuthKeyByBrand, filterContactsInOptOutTracking, getDate } from "../helpers/blipHelper.js";
import { Brand } from "../types/audience.js";
import { Tracking } from "../types/blip.js";

const PAGE_SIZE = 500;

export async function getOptOutContacts(brand: Brand) {
  const category = encodeURIComponent("Opt out Notificaciones Activas BMC");
  const authKey = getAuthKeyByBrand(brand);

  const startDate = getDate(-186); // Blip maximum interval for trackings is 186 days
  const endDate = getDate();

  const trackings: Tracking[] = [];

  // Reads page by page until a page comes back incomplete
  for (let skip = 0; ; skip += PAGE_SIZE) {
    const { status, reason, resource } = await getEventCounters(authKey, category, startDate, endDate, skip, PAGE_SIZE);

    if (status != "success") throw new Error(reason ? `[${reason.code}]: ${reason.description}` : status);

    trackings.push(...resource.items);

    if (resource.items.length < PAGE_SIZE) break;
  }

  return filterContactsInOptOutTracking(trackings);
}
