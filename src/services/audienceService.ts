import { getActiveReservations } from "../clients/stellantisClient.js";
import { formatAudience } from "./audienceFormatter.js";
import { getOptOutContacts } from "./blipService.js";

type GetAudienceParams = {
  eventId?: string;
  brand?: string;
  startDate?: string;
  optOut?: boolean;
};

export async function getAudience({ eventId, brand, startDate, optOut }: GetAudienceParams) {
  const reservations = await getActiveReservations(eventId);

  const audience = formatAudience(reservations);

  if (!optOut) return audience;

  if (!brand || !startDate) {
    throw new Error("`brand` and `startDate` are required to filter opt-out contacts");
  }

  const optOutContacts = await getOptOutContacts(brand, startDate);

  if (optOutContacts.length == 0) return { status: `Opt-Out returned 0 contacts in date '${startDate}'`, audience };

  return audience.filter(({ phone }) => !optOutContacts.includes(phone));
}