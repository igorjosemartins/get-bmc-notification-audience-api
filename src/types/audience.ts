export const BRANDS = ["Ram", "Jeep", "Fiat", "Peugeot", "Citroën", "DS Automobiles"] as const;

export type Brand = (typeof BRANDS)[number];

export type FormattedAudienceContact = {
  name: string;
  phone: string;
};

export type AudienceResult = {
  data: FormattedAudienceContact[];
  // Contacts removed from the audience for being in the brand opt-out, only for the types that filter by opt-out
  optOuts?: FormattedAudienceContact[];
  // Contacts removed from the audience for being already subscribed to the event, only for `convocatoria`
  subscribers?: FormattedAudienceContact[];
};
