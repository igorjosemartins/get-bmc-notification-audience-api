import { randomUUID } from "node:crypto";
import { config } from "../config.js";
import { createHttpClient } from "./httpClient.js";

type EventCounters = {
  status: "success" | "failure";
  resource: {
    total: number;
    itemType: string;
    items: Tracking[];
    hasNextChunk: boolean;
    requestId: string;
  };
  reason?: {
    code: number;
    description: string;
  }
}

export type Tracking = {
  storageDate: string;
  category: string;
  action: string;
  count: number;
}

export async function getEventCounters(authKey: string, category: string, startDate: string): Promise<EventCounters> {
  const client = createHttpClient({
    baseUrl: config.blip.baseUrl,
    headers: { Authorization: authKey }
  });

  const body = {
    id: randomUUID(),
    to: "postmaster@analytics.msging.net",
    method: "get",
    uri: `/event-track/${category}?startDate=${encodeURIComponent(startDate)}`
  };

  return await client.post("/commands", body);
}