import { z } from "zod";
import { normalizeToUpperCase } from "../helpers/stellantisHelper.js";
import { BadRequestError } from "../helpers/httpErrors.js";
import { BRANDS, Brand } from "../types/audience.js";
import { IsoDateString } from "../types/stellantis.js";

const listOf = (values: readonly string[]) => values.map(value => `'${value}'`).join(", ");

const requiredString = z.string({ error: issue => (issue.input === undefined ? "is mandatory" : "must be a string") });

const eventId = requiredString.regex(/^\d+$/, "must be a positive integer").transform(Number);

// Same format as the Stellantis `fecha` (and the `isoDate` returned by /audience-available-dates)
const isoDate = requiredString
  .pipe(z.iso.datetime({ error: "must be an ISO 8601 UTC date, e.g. '2026-09-29T22:00:00.000Z'" }))
  .transform(value => value as IsoDateString);

// Case and accent insensitive match, returning the canonical name (e.g. "citroen" -> "Citroën")
const brand = requiredString.transform((value, ctx) => {
  const found = BRANDS.find(b => normalizeToUpperCase(b) === normalizeToUpperCase(value));

  if (found) return found as Brand;

  ctx.addIssue({ code: "custom", message: `'${value}' is invalid, expected one of: ${listOf(BRANDS)}` });

  return z.NEVER;
});

// Accepts ?provinces=A and ?provinces=A&provinces=B, always as an array (or undefined when empty)
const provinces = z
  .union([z.string(), z.array(z.string())])
  .optional()
  .transform(value => {
    const list = [value ?? []].flat().filter(Boolean);

    return list.length ? list : undefined;
  });

// Each notification type declares only the params it uses; any other param is ignored
const NOTIFICATION_TYPES = ["confirmacion", "beneficio", "convocatoria"] as const;

export const audienceQuerySchema = z.discriminatedUnion(
  "notificationType",
  [
    z.object({ notificationType: z.literal("confirmacion"), eventId, isoDate }),
    z.object({ notificationType: z.literal("beneficio"), eventId, isoDate, brand }),
    // No isoDate: convocatoria excludes every subscriber of the event, whatever the date
    z.object({ notificationType: z.literal("convocatoria"), eventId, brand, provinces }),
  ],
  // Here `issue.input` is the whole query, not the notificationType value
  {
    error: issue => {
      const value = (issue.input as { notificationType?: unknown } | undefined)?.notificationType;

      return `${value === undefined ? "is mandatory" : `'${value}' is invalid`}, expected one of: ${listOf(NOTIFICATION_TYPES)}`;
    },
  },
);

export const eventAvailableDatesQuerySchema = z.object({ eventId });

export function parseQuery<T extends z.ZodType>(schema: T, query: unknown): z.output<T> {
  const result = schema.safeParse(query);

  if (!result.success) {
    const issues = result.error.issues.map(issue => `'${issue.path.join(".")}' ${issue.message}`);

    throw new BadRequestError(`Invalid query params: ${issues.join("; ")}.`);
  }

  return result.data;
}
