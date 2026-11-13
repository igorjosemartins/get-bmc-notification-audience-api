// Internal phone format: digits only, country code + number, WITHOUT "+" (e.g. "5491165633136"), 8 to 15 digits.
// Every phone that comes from outside (Stellantis, Blip, opt-out API, redirect link API, the front) is cleaned here
// before being compared or returned: never assume an external API sends it with or without the "+".
// The "+" is added only by the front, in the CSV downloaded for the dispatch
export function cleanPhone(value: unknown) {
  if (typeof value !== "string" && typeof value !== "number") return null;

  const digits = String(value).replace(/\D/g, "");

  return digits.length >= 8 && digits.length <= 15 ? digits : null;
}
