// An opt-out phone must be "+" + country code + number, digits only (e.g. "+5491165633136", "+5531998082007").
// The phones are not reformatted: they come from WhatsApp ids with the country code already, from any country
const INTERNATIONAL_PHONE = /^\+\d{8,15}$/;

export function isInternationalPhone(phone: string) {
  return INTERNATIONAL_PHONE.test(phone);
}
