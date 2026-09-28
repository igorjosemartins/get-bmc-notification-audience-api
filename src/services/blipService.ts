import { getEventCounters } from "../clients/blipClient.js";
import { getAuthKeyByBrand, filterContactsInOptOutTracking, getDate } from "../helpers/blipHelper.js";
import { Brand } from "../types/audience.js";

export async function getOptOutContacts(brand: Brand) {
  const category = encodeURIComponent("Opt out Notificaciones Activas BMC");
  const authKey = getAuthKeyByBrand(brand);

  const startDate = getDate(-186); // Blip maximum interval for trackings is 186 days
  const endDate = getDate();

  const { status, reason, resource } = await getEventCounters(authKey, category, startDate, endDate);

  if (status != "success") throw new Error(reason ? `[${reason.code}]: ${reason.description}` : status);

  return filterContactsInOptOutTracking(resource.items);
}