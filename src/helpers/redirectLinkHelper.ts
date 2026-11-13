import { formatPhone } from "./stellantisHelper.js";
import { cleanPhone } from "./phoneHelper.js";

// Puts a phone (cleaned to digits only, see cleanPhone) in the format of the event subscribers, so both sides can be
// compared:
// - already "549" + 10 digits (e.g. "5491112345678"): kept;
// - other Argentine numbers ("54..."): formatPhone, the same rule of the subscribers ("549...");
// - other countries (e.g. "55..." from Brazil): kept.
// Invalid (see cleanPhone) returns null
export function toAudiencePhone(value: unknown) {
  const digits = cleanPhone(value);

  if (!digits || /^549\d{10}$/.test(digits)) return digits;

  return digits.startsWith("54") ? formatPhone(digits) : digits;
}
