import { config } from "../config.js";
import { createHttpClient } from "./httpClient.js";
import { RedirectLinkCounts } from "../types/redirectLink.js";

// The redirect link API needs no authentication
const client = createHttpClient({ baseUrl: config.redirectLink.baseUrl });

// Clicks on the link https://redirect-api.digitalbot.com.br/<hashId>. The hashId is validated by the schema
// (letters, digits, "-" and "_"), so it can't change the path
export async function getRedirectLinkCounts(hashId: string): Promise<RedirectLinkCounts> {
  return await client.get(`/counts/${encodeURIComponent(hashId)}`);
}
