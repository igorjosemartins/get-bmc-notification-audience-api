import { randomUUID } from "node:crypto";
import { config } from "../config.js";
import { createHttpClient } from "./httpClient.js";
import { EventCounters } from "../types/blip.js";

export async function getEventCounters(authKey: string, category: string, startDate: string, endDate: string): Promise<EventCounters> {
  const client = createHttpClient({
    baseUrl: config.blip.baseUrl,
    headers: { Authorization: authKey }
  });

  const body = {
    id: randomUUID(),
    to: "postmaster@analytics.msging.net",
    method: "get",
    uri: `/event-track/${category}?startDate=${startDate}&endDate=${endDate}&take=500`
  };

  return await client.post("/commands", body);
}