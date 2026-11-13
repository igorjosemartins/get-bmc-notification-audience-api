import type { FastifyBaseLogger } from "fastify";
import { getBlipOptOutPhones } from "./blipService.js";
import { addOptOutApiPhone, getOptOutApiPhones } from "./optOutApiService.js";
import { BLIP_BRANDS } from "../helpers/blipHelper.js";
import { BadRequestError } from "../helpers/httpErrors.js";
import { cleanPhone } from "../helpers/phoneHelper.js";
import { Brand } from "../types/audience.js";
import { OptOutMigrationResult } from "../types/optOut.js";

// POSTs to the opt-out API running at the same time, per brand
const CONCURRENCY = 5;

// Copies the Blip opt-outs (last 188 days) to the opt-out API, one POST /OptOut per phone. Phones already in the
// API are skipped, so running it again only sends what is missing (including what failed before).
// Without `brand`, every brand with an active Blip key (BLIP_BRANDS), one after the other
export async function migrateBlipOptOuts(brand: Brand | undefined, log: FastifyBaseLogger) {
  const brands: readonly Brand[] = brand ? [brand] : BLIP_BRANDS;

  if (brand && !(BLIP_BRANDS as readonly Brand[]).includes(brand)) {
    throw new BadRequestError(`Invalid query params: 'brand' '${brand}' has no Blip key enabled, expected one of: ${BLIP_BRANDS.join(", ")}.`);
  }

  const results: Partial<Record<Brand, OptOutMigrationResult>> = {};

  for (const b of brands) {
    results[b] = await migrateBrand(b);

    const { blip, migrated, alreadyMigrated, invalid, failed } = results[b];
    const level = failed.length ? "error" : "info";
    log[level]({ brand: b, blip, migrated: migrated.length, alreadyMigrated, invalid: invalid.length, failed: failed.length }, "opt-out migration from Blip");
  }

  return results;
}

async function migrateBrand(brand: Brand): Promise<OptOutMigrationResult> {
  const [blipPhones, apiPhones] = await Promise.all([getBlipOptOutPhones(brand), getOptOutApiPhones(brand)]);
  const existing = new Set(apiPhones);

  // Both sides are already digits only (getBlipOptOutPhones and getOptOutApiPhones clean them); cleaned again so only
  // valid numbers are sent, without "+"
  const invalid = blipPhones.filter(phone => cleanPhone(phone) === null);
  const toSend = [...new Set(blipPhones.map(cleanPhone).filter(phone => phone !== null))].filter(phone => !existing.has(phone));

  const migrated: string[] = [];
  const failed: OptOutMigrationResult["failed"] = [];

  await forEachLimited(toSend, CONCURRENCY, async phone => {
    try {
      await addOptOutApiPhone(brand, phone);
      migrated.push(phone);
    } catch (error) {
      failed.push({ phone, error: error instanceof Error ? error.message : String(error) });
    }
  });

  return { blip: blipPhones.length, migrated, alreadyMigrated: blipPhones.length - invalid.length - toSend.length, invalid, failed };
}

// Runs `task` for every item, at most `limit` at a time
async function forEachLimited<T>(items: T[], limit: number, task: (item: T) => Promise<void>) {
  let next = 0;

  const worker = async () => {
    while (next < items.length) await task(items[next++]);
  };

  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
}
