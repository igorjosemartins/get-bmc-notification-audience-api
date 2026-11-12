import { config } from "../config.js";
import { createHttpClient } from "./httpClient.js";
import { OptOutApiResponse } from "../types/optOut.js";

// The opt-out API needs no authentication
const client = createHttpClient({ baseUrl: config.optOut.baseUrl });

// GET /OptOut pages each brand's phones: `page` (from 1) and `pageSize` (default 50, at most 100), while each
// brand's `length` is its total. Without paging only the first 50 phones of each brand would come back
const PAGE_SIZE = 100;
// Safety stop: 1,000 pages of 100 = 100,000 opt-outs per brand
const MAX_PAGES = 1000;

// Every phone of every page. Without `brand`, every brand the API holds
export async function getOptOuts(brand?: string): Promise<OptOutApiResponse> {
  const query = (page: number) =>
    `/OptOut?${new URLSearchParams({ ...(brand && { brand }), page: String(page), pageSize: String(PAGE_SIZE) })}`;

  const first = await client.get<OptOutApiResponse>(query(1));
  const data = Object.fromEntries(Object.entries(first.data ?? {}).map(([key, value]) => [key, { ...value, data: [...value.data] }]));

  // Pages needed by the brand with the most phones; a page that adds nothing ends it early
  const pages = Math.min(MAX_PAGES, Math.max(1, ...Object.values(data).map(value => Math.ceil(value.length / PAGE_SIZE))));

  for (let page = 2; page <= pages; page++) {
    const next = await client.get<OptOutApiResponse>(query(page));
    let added = 0;

    for (const [key, value] of Object.entries(next.data ?? {})) {
      (data[key] ??= { length: value.length, data: [] }).data.push(...value.data);
      added += value.data.length;
    }

    if (!added) break;
  }

  return { length: Object.keys(data).length, data };
}

export async function postOptOut(brand: string, phoneNumber: string) {
  return await client.post("/OptOut", { brand, phoneNumber });
}
