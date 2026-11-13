import { ContactData } from "../types/stellantis.js";
import { FormattedAudienceContact } from "../types/audience.js";

export function formatAudience(reservations: ContactData[]): FormattedAudienceContact[] {
  const audience = new Map<string, FormattedAudienceContact>();

  reservations
    .filter(({ telefono }) => telefono && telefono != "--")
    .forEach(({ nombre, apellido, telefono }) => {
      const name = formatName((nombre == apellido) ? nombre : `${nombre} ${apellido}`);
      const phone = formatPhone(telefono);

      if (!audience.has(phone)) audience.set(phone, { name, phone });
    });

  return [...audience.values()];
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

// Argentine phone in the internal format (digits only, without "+"): everything that is not a digit and the
// "549"/"54"/"9" prefix are removed, then "549" is added (so it doesn't matter whether Stellantis sends it with "+",
// country code or neither)
export function formatPhone(phone: string) {
  try {
    const formattedPhone = String(phone ?? "").replace(/\D/g, "").replace(/^(549|54|9)/, "");

    return `549${formattedPhone}`;
  } catch (_) {
    return phone;
  }
}

export function normalizeToUpperCase(value: string) {
  try {
    return String(value || "")
      .trim()
      .normalize("NFD")
      .replace(/[^A-Z]/gi, "") // after NFD, accents are separate chars and get removed too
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
      .reverse()
      .join("/");
  } catch (_) {
    return isoString;
  }
}