import type { FastifyBaseLogger } from "fastify";
import { loginWithPassword } from "../services/authService.js";
import { parseBody } from "../schemas/audienceSchemas.js";
import { loginBodySchema } from "../schemas/authSchemas.js";

export async function postLoginController(rawBody: unknown, ip: string, log: FastifyBaseLogger) {
  const { email, password } = parseBody(loginBodySchema, rawBody);

  return loginWithPassword(email, password, ip, log);
}
