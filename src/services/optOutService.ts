import { getAllBlipOptOutPhones, getBlipOptOutPhones } from "./blipService.js";
import { Brand } from "../types/audience.js";

// Source-agnostic opt-outs: the rest of the API uses these, so switching the source (today the Blip tracking,
// later the opt-out database API) only changes this file. Each source keeps its own service and routes.

export async function getOptOutPhones(brand: Brand) {
  return await getBlipOptOutPhones(brand);
}

export async function getAllOptOutPhones() {
  return await getAllBlipOptOutPhones();
}
