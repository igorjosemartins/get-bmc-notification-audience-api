import type { FastifyBaseLogger } from "fastify";
import { getAllOptOutPhones, getOptOutPhones } from "../services/optOutService.js";
import { getAllBlipOptOutPhones, getBlipOptOutPhones } from "../services/blipService.js";
import { migrateBlipOptOuts } from "../services/optOutMigrationService.js";
import { parseQuery } from "../schemas/audienceSchemas.js";
import { optOutMigrationQuerySchema, optOutQuerySchema } from "../schemas/optOutSchemas.js";

// Current opt-out source (see services/optOutService.ts)

export async function getOptOutController(rawQuery: unknown) {
  const { brand } = parseQuery(optOutQuerySchema, rawQuery);

  return await getOptOutPhones(brand);
}

export async function getAllOptOutController() {
  return await getAllOptOutPhones();
}

// Always the Blip tracking, whatever the current source is

export async function getBlipOptOutController(rawQuery: unknown) {
  const { brand } = parseQuery(optOutQuerySchema, rawQuery);

  return await getBlipOptOutPhones(brand);
}

export async function getAllBlipOptOutController() {
  return await getAllBlipOptOutPhones();
}

// Copies the Blip opt-outs to the opt-out API (one brand, or all with a Blip key)

export async function postOptOutMigrationController(rawQuery: unknown, log: FastifyBaseLogger) {
  const { brand } = parseQuery(optOutMigrationQuerySchema, rawQuery);

  return await migrateBlipOptOuts(brand, log);
}
