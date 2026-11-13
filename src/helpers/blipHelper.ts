import { config } from "../config.js";
import { Tracking } from "../types/blip.js";
import { Brand } from "../types/audience.js";
import { normalizeToUpperCase } from "./stellantisHelper.js";
import { cleanPhone } from "./phoneHelper.js";

// Brands with an active Blip router key in getAuthKeyByBrand; keep both in sync when a key is enabled
export const BLIP_BRANDS = ["Fiat", "Jeep", "Ram", "Peugeot", "Citroën"] as const satisfies readonly Brand[];

export type BlipBrand = (typeof BLIP_BRANDS)[number];

export function getAuthKeyByBrand(brand: Brand) {
  switch (normalizeToUpperCase(brand)) {
    case "FIAT":
      return config.blip.fiatAuthKey;
    case "JEEP":
      return config.blip.jeepAuthKey;
    case "RAM":
      return config.blip.ramAuthKey;
    case "PEUGEOT":
      return config.blip.peugeotAuthKey;
    case "CITROEN":
      return config.blip.citroenAuthKey;
    // case "DSAUTOMOBILES":
    //   return config.blip.dsAuthKey;
    // case "LEAPMOTOR":
    //   return config.blip.leapmotorAuthKey;
    default:
      throw new Error(`Unknown brand: ${brand}`);
  }
}

export function filterContactsInOptOutTracking(trackings: Tracking[]): string[] {
  return trackings
    .map(t => {
      // action: 28/07/2026 17:46:01 | stellantis_arg_peugeot_peugeotlions_bmc_beneficio_00 | Peugeot | 29/07/2026 10:01:18 | 5491165633136 | 5491165633136@wa.gw.msging.net | Cancelar
      const fields = t.action.split("|").map(field => field.trim());

      // Some trackings come with the phone field empty, so the number is taken from the UserId field.
      // Digits only (with or without "+" in the tracking)
      return cleanPhone(fields[4]) ?? getPhoneFromUserId(fields[5] ?? "");
    })
    .filter(phone => phone !== null);
}

// "554812345678@wa.gw.msging.net" (or "+554812345678@...") -> "554812345678" (the number already has the country
// code). Anything else (empty, another channel, invalid number) returns null
export function getPhoneFromUserId(userId: string) {
  const match = String(userId ?? "").trim().match(/^(.+)@wa\.gw\.msging\.net$/i);

  return match ? cleanPhone(match[1]) : null;
}

export function getDate(days = 0) {
  const date = new Date();
  
  date.setUTCDate(date.getUTCDate() + days);

  return date.toISOString().split("T")[0];
}