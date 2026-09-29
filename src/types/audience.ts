export const BRANDS = ["Ram", "Jeep", "Fiat", "Peugeot", "Citroën", "DS Automobiles"] as const;

export type Brand = (typeof BRANDS)[number];

export type FormattedAudienceContact = {
  name: string;
  phone: string;
};

// lanzamiento audiences have no name, only the phone
export type PhoneContact = {
  phone: string;
};

// Why a contact was left out of the audience
export type ExclusionReason = "optOut" | "subscribed";

export type AudienceResult<T = FormattedAudienceContact> = {
  data: T[];
  // Contacts removed from the audience, by reason. Only for the types that filter them out
  excluded?: Partial<Record<ExclusionReason, T[]>>;
};
