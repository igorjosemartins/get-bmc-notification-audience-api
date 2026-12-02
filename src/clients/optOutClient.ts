import { z } from "zod";
import { config } from "../config.js";
import { createHttpClient } from "./httpClient.js";
import { OPT_OUT_FRONT, OptOutApiPhones, OptOutApiResponse } from "../types/optOut.js";

// The opt-out API needs no authentication
const client = createHttpClient({ baseUrl: config.optOut.baseUrl });

// GET /OptOut pages each brand's phones: `page` (from 1) and `pageSize` (default 50, at most 100), while each
// front's `length` is its total. Without paging only the first 50 phones of each brand would come back
const PAGE_SIZE = 100;
// Safety stop: 1,000 pages of 100 = 100,000 opt-outs per brand
const MAX_PAGES = 1000;

// { <brand>: { <front>: { length, data } } }. Anything else fails the request (500), instead of silently returning
// no opt-outs, which would put opted-out contacts in the audience
const responseSchema = z.record(
  z.string(),
  z.record(z.string(), z.object({ length: z.number(), data: z.array(z.unknown()) })),
);

// Every BMC phone of every page, by the API's brand key. Without `brand`, every brand the API holds.
// `front` is always sent (without it the API returns every front)
export async function getOptOuts(brand?: string): Promise<OptOutApiPhones> {
  const query = (page: number) =>
    `/OptOut?${new URLSearchParams({ ...(brand && { brand }), front: OPT_OUT_FRONT, page: String(page), pageSize: String(PAGE_SIZE) })}`;

  const first = await getPage(query(1));
  const data: OptOutApiPhones = Object.fromEntries(Object.entries(first).map(([key, value]) => [key, [...value.data]]));

  // Pages needed by the brand with the most phones; a page that adds nothing ends it early
  const pages = Math.min(MAX_PAGES, Math.max(1, ...Object.values(first).map(value => Math.ceil(value.length / PAGE_SIZE))));

  for (let page = 2; page <= pages; page++) {
    const next = await getPage(query(page));
    let added = 0;

    for (const [key, value] of Object.entries(next)) {
      (data[key] ??= []).push(...value.data);
      added += value.data.length;
    }

    if (!added) break;
  }

  return data;
}

// One page, only the BMC front of each brand (brands without it are left out)
async function getPage(path: string) {
  const parsed = responseSchema.safeParse(await client.get<OptOutApiResponse>(path));

  if (!parsed.success) throw new Error(`Unexpected response from the opt-out API: GET ${path}`);

  return Object.fromEntries(
    Object.entries(parsed.data).flatMap(([brand, fronts]) => (fronts[OPT_OUT_FRONT] ? [[brand, fronts[OPT_OUT_FRONT]]] : [])),
  );
}

// `front` is required by the API
export async function postOptOut(brand: string, phoneNumber: string) {
  return await client.post("/OptOut", { brand, front: OPT_OUT_FRONT, phoneNumber });
}
