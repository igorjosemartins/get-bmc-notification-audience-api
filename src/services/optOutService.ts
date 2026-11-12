import { getAllOptOutApiPhones, getOptOutApiPhones } from "./optOutApiService.js";
import { Brand } from "../types/audience.js";

// Source-agnostic opt-outs: the rest of the API uses these, so switching the source only changes this file.
// Today: the opt-out API (database). Each source keeps its own service and routes (the Blip ones: /opt-out/blip*)

export async function getOptOutPhones(brand: Brand) {
  return await getOptOutApiPhones(brand);
}

export async function getAllOptOutPhones() {
  return await getAllOptOutApiPhones();
}
