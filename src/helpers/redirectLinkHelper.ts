import { formatPhone } from "./stellantisHelper.js";

// Puts a phone in the format of the event subscribers, so both sides can be compared:
// - already "549" + 10 digits (e.g. "5491112345678"): only the "+" is added;
// - other Argentine numbers ("54..."): formatPhone, the same rule of the subscribers ("+549...");
// - other countries (e.g. "55..." from Brazil): kept, only with the "+".
// Fewer than 8 or more than 15 digits returns null
export function toAudiencePhone(phone: string) {
  const digits = String(phone ?? "").replace(/\D/g, "");

  if (digits.length < 8 || digits.length > 15) return null;

  if (/^549\d{10}$/.test(digits)) return `+${digits}`;

  return digits.startsWith("54") ? formatPhone(digits) : `+${digits}`;
}
