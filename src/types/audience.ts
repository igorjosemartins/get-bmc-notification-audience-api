export const BRANDS = ["Ram", "Jeep", "Fiat", "Peugeot", "Citroën", "DS Automobiles"] as const;

export type Brand = (typeof BRANDS)[number];

export type NotificationTypes = "confirmacion" | "beneficio" | "convocatoria";

export type FormattedAudienceContact = {
  name: string;
  phone: string;
};

export type AudienceQueryString = {
  notificationType: NotificationTypes;
  eventId: string;
  brand?: string;
  provinces?: string[];
};

export type EventAvailableDatesQuerystring = {
  eventId: string;
};