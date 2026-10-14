import { z } from "zod";
import { config } from "../config.js";

const requiredString = z.string({ error: issue => (issue.input === undefined ? "is mandatory" : "must be a string") });

// The collaborator's own email: it identifies who used the shared password in the logs
const email = requiredString
  .trim()
  .toLowerCase()
  .pipe(z.email({ error: "must be a valid email" }))
  .refine(value => value.endsWith(`@${config.auth.password?.emailDomain}`), {
    error: `must be an '@${config.auth.password?.emailDomain}' email`,
  });

export const loginBodySchema = z.object({ email, password: requiredString.min(1, "is mandatory") });
