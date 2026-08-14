import { config } from "../config.js";
import { getEventCounters, Tracking } from "../clients/blipClient.js";

export async function getOptOutContacts(brand: string, startDate: string) {
  const category = encodeURIComponent("Opt out Notificaciones Activas BMC");
  const authKey = getAuthKeyByBrand(brand);

  const { status, reason, resource } = await getEventCounters(authKey, category, startDate);

  if (status != "success") throw new Error(reason ? `[${reason.code}]: ${reason.description}` : status);

  return filterContactsInTracking(resource.items);
}

function getAuthKeyByBrand(brand: string) {
  switch (brand.toLowerCase()) {
    case "fiat":
      return config.blip.fiatAuthKey;
    case "jeep":
      return config.blip.jeepAuthKey;
    case "ram":
      return config.blip.ramAuthKey;
    case "peugeot":
      return config.blip.peugeotAuthKey;
    case "citroen":
      return config.blip.citroenAuthKey;
    case "leapmotor":
      return config.blip.leapmotorAuthKey;
    default:
      throw new Error(`Unknown brand: ${brand}`);
  }
}

function filterContactsInTracking(trackings: Tracking[]): string[] {
  return trackings.map(t => {
    // action: 28/07/2026 17:46:01 | stellantis_arg_peugeot_peugeotlions_bmc_beneficio_00 | Peugeot | 29/07/2026 10:01:18 | 5491165633136 | 5491165633136@wa.gw.msging.net | Cancelar
    const phone = t.action.split(" | ")[4];
    return phone;
  });
}