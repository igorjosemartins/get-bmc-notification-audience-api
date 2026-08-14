import { getEventCounters } from "../clients/blipClient.js";
import { getAuthKeyByBrand, filterContactsInOptOutTracking } from "../helpers/blipHelper.js";
import { Brand } from "../types/audience.js";

export async function getOptOutContacts(brand: Brand, startDate: string) {
  const category = encodeURIComponent("Opt out Notificaciones Activas BMC");
  const authKey = getAuthKeyByBrand(brand);

  const { status, reason, resource } = await getEventCounters(authKey, category, startDate);

  if (status != "success") throw new Error(reason ? `[${reason.code}]: ${reason.description}` : status);

  return filterContactsInOptOutTracking(resource.items);
}