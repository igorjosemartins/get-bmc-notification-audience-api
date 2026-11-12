import { getOptOuts, postOptOut } from "../clients/optOutClient.js";
import { isInternationalPhone } from "../helpers/optOutHelper.js";
import { normalizeToUpperCase } from "../helpers/stellantisHelper.js";
import { logger } from "../logger.js";
import { BRANDS, Brand } from "../types/audience.js";
import { OptOutApiResponse } from "../types/optOut.js";

// Opt-outs of the opt-out API (database), the current source. Same shape as the Blip ones: "+<number>" phones,
// each once per brand

export async function getOptOutApiPhones(brand: Brand) {
  const { data } = await getOptOuts(toApiBrand(brand));

  return cleanPhones(brand, findBrand(data, brand) ?? []);
}

// Every brand in BRANDS (empty when the API has none), plus any other brand the API returns
export async function getAllOptOutApiPhones() {
  const { data } = await getOptOuts();

  const brands = new Map<string, string[]>(BRANDS.map(brand => [brand, findBrand(data, brand) ?? []]));

  for (const [key, value] of Object.entries(data ?? {})) {
    if (!BRANDS.some(brand => normalizeToUpperCase(brand) === normalizeToUpperCase(key))) brands.set(key, value.data);
  }

  return Object.fromEntries([...brands].map(([brand, phones]) => [brand, cleanPhones(brand, phones)]));
}

export async function addOptOutApiPhone(brand: Brand, phone: string) {
  await postOptOut(toApiBrand(brand), phone);
}

// The opt-out API stores brands without accents: "Citroën" -> "Citroen" (the other brands are unchanged)
function toApiBrand(brand: Brand) {
  return brand.normalize("NFD").replace(/[̀-ͯ]/g, "");
}

// The API's brand keys are matched like our brand param: case, accents and spaces ignored ("Citroen" = "Citroën")
function findBrand(data: OptOutApiResponse["data"] | undefined, brand: string) {
  const key = Object.keys(data ?? {}).find(k => normalizeToUpperCase(k) === normalizeToUpperCase(brand));

  return key ? data?.[key]?.data : undefined;
}

// Phones out of the "+<country code><number>" format are dropped (and logged), the rest kept once each
function cleanPhones(brand: string, phones: string[]) {
  const valid = phones.filter(phone => typeof phone === "string" && isInternationalPhone(phone));

  if (valid.length < phones.length) {
    logger.warn({ brand, invalid: phones.length - valid.length }, "opt-out API returned phones out of the +<country code><number> format");
  }

  return [...new Set(valid)];
}
