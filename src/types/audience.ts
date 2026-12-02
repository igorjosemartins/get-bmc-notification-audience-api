export const BRANDS = ["Ram", "Jeep", "Fiat", "Peugeot", "Citroën", "DS Automobiles", "Leapmotor"] as const;

export type Brand = (typeof BRANDS)[number];

export type FormattedAudienceContact = {
  name: string;
  phone: string;
};

// lanzamiento audiences have no name, only the phone
export type PhoneContact = {
  phone: string;
};

// Contact sent in the body (reenganche: the convocatoria audience, read by the front from the CSV it generated)
export type InputContact = {
  name: string;
  phone: string;
};

// Why a contact was left out of the audience
// notInBase (reenganche): clicked the redirect link but are not in the convocatoria audience sent, so only { phone }
export type ExclusionReason = "optOut" | "subscribed" | "notInBase";

export type AudienceResult<T = FormattedAudienceContact> = {
  data: T[];
  // Contacts removed from the audience, by reason. Only for the types that filter them out
  excluded?: Partial<Record<ExclusionReason, (T | PhoneContact)[]>>;
};
