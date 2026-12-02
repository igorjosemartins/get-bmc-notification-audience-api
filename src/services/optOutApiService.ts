import { getOptOuts, postOptOut } from "../clients/optOutClient.js";
import { cleanPhone } from "../helpers/phoneHelper.js";
import { normalizeToUpperCase } from "../helpers/stellantisHelper.js";
import { logger } from "../logger.js";
import { BRANDS, Brand } from "../types/audience.js";
import { OptOutApiPhones } from "../types/optOut.js";

// Opt-outs of the opt-out API (database), the current source, only of the BMC front (the client asks only for it).
// Same shape as the Blip ones: phones with digits only (cleaned, whatever format the API returns), each once per brand

export async function getOptOutApiPhones(brand: Brand) {
  const data = await getOptOuts(toApiBrand(brand));

  return cleanPhones(brand, findBrand(data, brand) ?? []);
}

// Every brand in BRANDS (empty when the API has none), plus any other brand the API returns
export async function getAllOptOutApiPhones() {
  const data = await getOptOuts();

  const brands = new Map<string, unknown[]>(BRANDS.map(brand => [brand, findBrand(data, brand) ?? []]));

  for (const [key, phones] of Object.entries(data)) {
    if (!BRANDS.some(brand => isSameBrand(key, brand))) brands.set(key, phones);
  }

  return Object.fromEntries([...brands].map(([brand, phones]) => [brand, cleanPhones(brand, phones)]));
}

// Sent in the internal format, digits only without "+": every base, API and database gets the phone without "+".
// The client adds the BMC front
export async function addOptOutApiPhone(brand: Brand, phone: string) {
  await postOptOut(toApiBrand(brand), phone);
}

// Brand names of the opt-out API: without accents ("Citroën" -> "Citroen") and "DS" instead of "DS Automobiles"
// (it answers 400 to "DS Automobiles"). The other brands are unchanged
function toApiBrand(brand: Brand) {
  if (brand === "DS Automobiles") return "DS";

  return brand.normalize("NFD").replace(/[̀-ͯ]/g, "");
}

// The API's brand keys are matched against the API name of our brand, ignoring case, accents and spaces
// ("Citroën" = "Citroen", "DS" = "DS Automobiles")
function isSameBrand(apiKey: string, brand: Brand) {
  return normalizeToUpperCase(apiKey) === normalizeToUpperCase(toApiBrand(brand));
}

function findBrand(data: OptOutApiPhones, brand: Brand) {
  const key = Object.keys(data).find(k => isSameBrand(k, brand));

  return key ? data[key] : undefined;
}

// Phones are cleaned to digits only (with or without "+" in the API); invalid ones are dropped (and logged), the rest
// kept once each
function cleanPhones(brand: string, phones: unknown[]) {
  const valid = phones.map(cleanPhone).filter(phone => phone !== null);

  if (valid.length < phones.length) {
    logger.warn({ brand, invalid: phones.length - valid.length }, "opt-out API returned invalid phones");
  }

  return [...new Set(valid)];
}
