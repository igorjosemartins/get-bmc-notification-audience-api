// Fronts of the opt-out API: CC, BMC and SC. This tool only uses BMC; opt-outs of the other fronts don't matter
export const OPT_OUT_FRONT = "BMC";

// GET /OptOut of the opt-out API, by brand and front: { Fiat: { BMC: { length, data: ["5548991920998"] } }, ... }.
// Each front's `length` is its total; `data` is one page
export type OptOutApiFront = { length: number; data: unknown[] };
export type OptOutApiResponse = Record<string, Record<string, OptOutApiFront>>;

// The BMC opt-outs of every page, by the API's brand key: { Fiat: ["5548991920998"], DS: [...] }
export type OptOutApiPhones = Record<string, unknown[]>;

// Result of migrating one brand's Blip opt-outs to the opt-out API
export type OptOutMigrationResult = {
  // Opt-out phones read from the Blip tracking (last 188 days)
  blip: number;
  // Sent now with POST /OptOut
  migrated: string[];
  // Already in the opt-out API, so not sent again
  alreadyMigrated: number;
  // Invalid phones (see cleanPhone), so not sent
  invalid: string[];
  // POST /OptOut failed: sent again on the next migration
  failed: { phone: string; error: string }[];
};
