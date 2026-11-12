// GET /OptOut of the opt-out API: { length: <brands>, data: { Fiat: { length, data: ["+5548991920998"] }, ... } }
export type OptOutApiResponse = {
  length: number;
  data: Record<string, { length: number; data: string[] }>;
};

// Result of migrating one brand's Blip opt-outs to the opt-out API
export type OptOutMigrationResult = {
  // Opt-out phones read from the Blip tracking (last 188 days)
  blip: number;
  // Sent now with POST /OptOut
  migrated: string[];
  // Already in the opt-out API, so not sent again
  alreadyMigrated: number;
  // Not in the "+<country code><number>" format, so not sent
  invalid: string[];
  // POST /OptOut failed: sent again on the next migration
  failed: { phone: string; error: string }[];
};
