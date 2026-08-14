export type Tracking = {
  storageDate: string;
  category: string;
  action: string;
  count: number;
}

export type EventCounters = {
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
