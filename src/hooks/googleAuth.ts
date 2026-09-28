import type { FastifyRequest, FastifyReply } from "fastify";
import { OAuth2Client } from "google-auth-library";
import { config } from "../config.js";
import { UnauthorizedError, ForbiddenError } from "../helpers/httpErrors.js";

declare module "fastify" {
  interface FastifyRequest {
    user?: { email: string; name?: string };
  }
}

const googleClient = new OAuth2Client();

// Expects the Google ID token sent by the front as `Authorization: Bearer <token>`
export async function googleAuth(request: FastifyRequest, reply: FastifyReply) {
  if (config.auth.devBypassEmail) return setUser(request, reply, { email: config.auth.devBypassEmail });

  const token = request.headers.authorization?.match(/^Bearer (.+)$/)?.[1];

  if (!token) throw new UnauthorizedError("Missing 'Authorization: Bearer <Google ID token>' header.");

  let payload;

  try {
    // Checks the signature, expiration and that the token was issued for this app (audience)
    const ticket = await googleClient.verifyIdToken({ idToken: token, audience: config.google.clientId });

    payload = ticket.getPayload();
  } catch {
    throw new UnauthorizedError("Invalid or expired Google ID token.");
  }

  // `hd` is only set for Google Workspace accounts of that domain, unlike the email suffix
  if (!payload?.email || !payload.email_verified || payload.hd !== config.google.allowedDomain) {
    throw new ForbiddenError(`Only '@${config.google.allowedDomain}' accounts are allowed.`);
  }

  setUser(request, reply, { email: payload.email, name: payload.name });
}

function setUser(request: FastifyRequest, reply: FastifyReply, user: NonNullable<FastifyRequest["user"]>) {
  request.user = user;
  // Fastify logs errors and "request completed" through reply.log, so both get the user
  request.log = reply.log = request.log.child({ user: user.email });
}
