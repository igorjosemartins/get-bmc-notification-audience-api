export type Brand = "Ram" | "Jeep" | "Fiat" | "Peugeot" | "Citroën" | "Abarth" | "DS Automobiles";

export type AudienceFilters = {
  optOut: boolean;
  eventUnsubscribers: boolean;
}

export type FormattedAudienceContact = {
  name: string;
  phone: string;
};

export type AudienceByEventQuerystring = {
  eventId: string;
  brand?: string;
  startDate?: string;
  optOut?: string;
};

export type AudienceByBrandQuerystring = {
  brand: string;
  startDate?: string;
  eventId?: string;
  optOut?: string;
  eventUnsubscribers?: string;
};

export type EventAvailableDatesQuerystring = {
  eventId: string;
};
