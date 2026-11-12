// GET /counts/{hashId} of the redirect link API. Only `phones.counts` is used; the other fields (clicks by day,
// state, region and country) are statistics. An unknown hash also answers 200, with everything empty
export type RedirectLinkCounts = {
  phones?: {
    // Phones without "+" (e.g. "5491112345678"), one item per phone
    counts?: { phone: string; clicks: number }[];
    total?: number;
  };
};
