import type { FastifyRequest, FastifyReply } from "fastify";
import { OAuth2Client } from "google-auth-library";
import { config } from "../config.js";
import { isSessionToken, verifySessionToken } from "../helpers/authHelper.js";
import { UnauthorizedError, ForbiddenError } from "../helpers/httpErrors.js";

type AuthMethod = "google" | "password" | "devBypass";

declare module "fastify" {
  interface FastifyRequest {
    user?: { email: string; name?: string; authMethod: AuthMethod };
  }
}

const googleClient = new OAuth2Client();

// Expects `Authorization: Bearer <token>`, where the token is either the Google ID token or the session token
// returned by POST /auth/login (email + shared password)
export async function authenticate(request: FastifyRequest, reply: FastifyReply) {
  if (config.auth.devBypassEmail) return setUser(request, reply, { email: config.auth.devBypassEmail, authMethod: "devBypass" });

  const token = request.headers.authorization?.match(/^Bearer (.+)$/)?.[1];

  if (!token) throw new UnauthorizedError("Missing 'Authorization: Bearer <token>' header.");

  if (isSessionToken(token)) return setUser(request, reply, verifyPasswordSession(token));

  setUser(request, reply, await verifyGoogleToken(token));
}

function verifyPasswordSession(token: string) {
  const passwordLogin = config.auth.password;

  // With the password login disabled (PASSWORD_LOGIN_ENABLED off), sessions already issued stop working
  if (!passwordLogin) throw new UnauthorizedError("Password login is disabled.");

  const payload = verifySessionToken(token, passwordLogin.tokenSecret);

  if (!payload) throw new UnauthorizedError("Invalid or expired session token.");

  // The domain may have changed since the token was issued
  if (!payload.email.endsWith(`@${passwordLogin.emailDomain}`)) {
    throw new ForbiddenError(`Only '@${passwordLogin.emailDomain}' accounts are allowed.`);
  }

  return { email: payload.email, authMethod: "password" as const };
}

async function verifyGoogleToken(token: string) {
  if (!config.google.clientId) throw new UnauthorizedError("Google login is disabled.");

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

  return { email: payload.email, name: payload.name, authMethod: "google" as const };
}

function setUser(request: FastifyRequest, reply: FastifyReply, user: NonNullable<FastifyRequest["user"]>) {
  request.user = user;
  // Fastify logs errors and "request completed" through reply.log, so both get the user
  request.log = reply.log = request.log.child({ user: user.email, auth: user.authMethod });
}
