import { getRedirectLinkCounts } from "../clients/redirectLinkClient.js";
import { toAudiencePhone } from "../helpers/redirectLinkHelper.js";
import { logger } from "../logger.js";

// Phones that clicked the redirect link, in the audience format ("+549..."), each once. The clicks count is ignored
export async function getRedirectLinkClickPhones(hashId: string) {
  const { phones } = await getRedirectLinkCounts(hashId);
  const counts = phones?.counts ?? [];

  const valid = counts.map(({ phone }) => toAudiencePhone(phone)).filter(phone => phone !== null);

  if (valid.length < counts.length) {
    logger.warn({ hashId, invalid: counts.length - valid.length }, "redirect link API returned invalid phones");
  }

  return new Set(valid);
}
