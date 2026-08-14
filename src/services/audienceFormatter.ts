import { ActiveReservation } from "../clients/stellantisClient.js";

export type FormattedAudienceContact = {
  name: string;
  phone: string;
};

export function formatAudience(reservations: ActiveReservation): FormattedAudienceContact[] {
  return reservations.data
    .filter(({ telefono }) => telefono && telefono != "--")
    .map(({ nombre, apellido, telefono }) => {
      const name = formatName(`${nombre} ${apellido}`)
      const phone = formatPhone(telefono);

      return { name, phone };
    });
}

function formatName(name: string) {
  try {
    return name
      .toLowerCase()
      .split(" ")
      .filter(Boolean)
      .map(word => `${word.charAt(0).toUpperCase()}${word.slice(1)}`)
      .join(" ");

  } catch (_) {
    return name;
  }
}

function formatPhone(phone: string) {
  try {
    const formattedPhone = phone.replace(/\D/g, "").replace(/^(549|54|9)/, "");

    return `+549${formattedPhone}`;

  } catch (_) {
    return phone;
  }
}