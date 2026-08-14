import { ContactData } from "../types/stellantis.js";
import { FormattedAudienceContact } from "../types/audience.js";

export function formatAudience(reservations: ContactData[]): FormattedAudienceContact[] {
  return reservations
    .filter(({ telefono }) => telefono && telefono != "--")
    .map(({ nombre, apellido, telefono }) => {
      const name = formatName(`${nombre} ${apellido}`)
      const phone = formatPhone(telefono);

      return { name, phone };
    });
}

export function formatName(name: string) {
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

export function formatPhone(phone: string) {
  try {
    const formattedPhone = phone.replace(/\D/g, "").replace(/^(549|54|9)/, "");

    return `+549${formattedPhone}`;
  } catch (_) {
    return phone;
  }
}

export function normalizeToUpperCase(value: string) {
  try {
    return String(value || "")
      .trim()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toUpperCase();
  } catch (_) {
    return value;
  }
}

export function formatDate(isoString: string) {
  try {
    return new Date(isoString)
      .toISOString()
      .split("T")[0]
      .split("-")
      .reverse();
  } catch (_) {
    return isoString;
  }
}