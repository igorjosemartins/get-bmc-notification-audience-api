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
export const brand = requiredString.transform((value, ctx) => {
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

// Types whose audience is sent in the POST /audience body instead of fetched from Stellantis
const BODY_NOTIFICATION_TYPES = ["lanzamiento", "reenganche"] as const;

export const MAX_USER_IDS = 200_000;
export const MAX_CONTACTS = 200_000;

// Here `issue.input` is the whole query (or body), not the notificationType value
const notificationTypeError = (types: readonly string[]) => (issue: { input?: unknown }) => {
  const value = (issue.input as { notificationType?: unknown } | undefined)?.notificationType;

  return `${value === undefined ? "is mandatory" : `'${value}' is invalid`}, expected one of: ${listOf(types)}`;
};

export const audienceQuerySchema = z.discriminatedUnion(
  "notificationType",
  [
    z.object({ notificationType: z.literal("confirmacion"), eventId, isoDate }),
    z.object({ notificationType: z.literal("beneficio"), eventId, isoDate, brand }),
    z.object({ notificationType: z.literal("convocatoria"), eventId, isoDate, brand, provinces }),
  ],
  { error: notificationTypeError(NOTIFICATION_TYPES) },
);

// Raw values of the report's UserId column; empty or invalid values are discarded by the service
const userIds = z
  .array(z.string({ error: "must be a string" }), {
    error: issue => (issue.input === undefined ? "is mandatory" : "must be a list of strings"),
  })
  .min(1, "must have at least one item")
  .max(MAX_USER_IDS, `must have at most ${MAX_USER_IDS} items`);

// In the body the eventId is a JSON number (in the query it is a string)
const bodyEventId = z
  .number({ error: issue => (issue.input === undefined ? "is mandatory" : "must be a number") })
  .int("must be a positive integer")
  .positive("must be a positive integer");

// Hash of the redirect link (https://redirect-api.digitalbot.com.br/<hashId>). Only letters, digits, "-" and "_",
// since it goes in the path of the redirect link API
const hashId = requiredString.regex(/^[A-Za-z0-9_-]{1,64}$/, "must have only letters, digits, '-' and '_'");

// reenganche: the convocatoria audience ({ name, phone }). Phones are normalized by the service
const contacts = z
  .array(
    z.object({
      name: z.string({ error: "must be a string" }).default(""),
      phone: z.string({ error: issue => (issue.input === undefined ? "is mandatory" : "must be a string") }),
    }),
    { error: issue => (issue.input === undefined ? "is mandatory" : "must be a list of { name, phone }") },
  )
  .min(1, "must have at least one item")
  .max(MAX_CONTACTS, `must have at most ${MAX_CONTACTS} items`);

export const audienceBodySchema = z.discriminatedUnion(
  "notificationType",
  [
    z.object({ notificationType: z.literal("lanzamiento"), brand, userIds }),
    z.object({ notificationType: z.literal("reenganche"), eventId: bodyEventId, isoDate, hashId, contacts }),
  ],
  { error: notificationTypeError(BODY_NOTIFICATION_TYPES) },
);

export const eventAvailableDatesQuerySchema = z.object({ eventId });

export function parseQuery<T extends z.ZodType>(schema: T, query: unknown): z.output<T> {
  return parse(schema, query, "Invalid query params", "INVALID_QUERY_PARAMS");
}

export function parseBody<T extends z.ZodType>(schema: T, body: unknown): z.output<T> {
  return parse(schema, body ?? {}, "Invalid body", "INVALID_BODY");
}

function parse<T extends z.ZodType>(schema: T, input: unknown, prefix: string, code: BadRequestError["code"]): z.output<T> {
  const result = schema.safeParse(input);

  if (!result.success) {
    // Only the first issue of each field: a list with thousands of bad items would give a huge message
    const issues = result.error.issues
      .filter((issue, i, all) => all.findIndex(other => other.path[0] === issue.path[0]) === i)
      .map(issue => `'${issue.path.join(".")}' ${issue.message}`);

    throw new BadRequestError(`${prefix}: ${issues.join("; ")}.`, code);
  }

  return result.data;
}
