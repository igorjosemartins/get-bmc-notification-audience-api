import { randomUUID } from "node:crypto";
import { config } from "../config.js";
import { createHttpClient } from "./httpClient.js";
import { EventCounters } from "../types/blip.js";

// Blip uses OData-style paging ($take/$skip); without the "$" the params are ignored and only 20 items come back
export async function getEventCounters(
  authKey: string,
  category: string,
  startDate: string,
  endDate: string,
  skip = 0,
  take = 500,
): Promise<EventCounters> {
  const client = createHttpClient({
    baseUrl: config.blip.baseUrl,
    headers: { Authorization: authKey }
  });

  const body = {
    id: randomUUID(),
    to: "postmaster@analytics.msging.net",
    method: "get",
    uri: `/event-track/${category}?startDate=${startDate}&endDate=${endDate}&$skip=${skip}&$take=${take}`
  };

  return await client.post("/commands", body);
}
