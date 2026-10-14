import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

// Password hash format: "scrypt:<salt>:<hash>" (base64url), scrypt with Node's defaults (N=16384, r=8, p=1)
const KEY_LENGTH = 64;

export function hashPassword(password: string) {
  const salt = randomBytes(16);
  const hash = scryptSync(password, salt, KEY_LENGTH);

  return `scrypt:${salt.toString("base64url")}:${hash.toString("base64url")}`;
}

export function verifyPassword(password: string, storedHash: string) {
  const [scheme, salt, hash] = storedHash.split(":");

  if (scheme !== "scrypt" || !salt || !hash) throw new Error("PASSWORD_LOGIN_HASH has an invalid format, generate it with `npm run hash-password`");

  const expected = Buffer.from(hash, "base64url");
  const actual = scryptSync(password, Buffer.from(salt, "base64url"), expected.length);

  return timingSafeEqual(actual, expected);
}

// Session tokens are JWTs (HS256) signed by this API, so the front reads `email` and `exp` the same way it
// reads the Google ID token. `iss` tells them apart from Google's tokens (RS256, issued by accounts.google.com)
export const SESSION_TOKEN_ISSUER = "bmc-audience-api";

const HEADER = base64url(JSON.stringify({ alg: "HS256", typ: "JWT" }));

export type SessionTokenPayload = {
  iss: typeof SESSION_TOKEN_ISSUER;
  email: string;
  auth: "password";
  iat: number;
  exp: number;
};

export function signSessionToken(email: string, hours: number, secret: string) {
  const iat = Math.floor(Date.now() / 1000);
  const payload: SessionTokenPayload = { iss: SESSION_TOKEN_ISSUER, email, auth: "password", iat, exp: iat + hours * 3600 };
  const unsigned = `${HEADER}.${base64url(JSON.stringify(payload))}`;

  return { token: `${unsigned}.${sign(unsigned, secret)}`, payload };
}

// Whether the token claims to be one of ours (not verified yet), to choose between this and the Google check
export function isSessionToken(token: string) {
  return token.split(".")[0] === HEADER;
}

// Returns the payload of a valid, unexpired session token, or null
export function verifySessionToken(token: string, secret: string): SessionTokenPayload | null {
  const [header, body, signature] = token.split(".");

  if (header !== HEADER || !body || !signature) return null;

  const expected = Buffer.from(sign(`${header}.${body}`, secret));
  const actual = Buffer.from(signature);

  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null;

  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString()) as SessionTokenPayload;

    if (payload.iss !== SESSION_TOKEN_ISSUER || typeof payload.email !== "string" || typeof payload.exp !== "number") return null;

    return payload.exp * 1000 > Date.now() ? payload : null;
  } catch {
    return null;
  }
}

function sign(value: string, secret: string) {
  return createHmac("sha256", secret).update(value).digest("base64url");
}

function base64url(value: string) {
  return Buffer.from(value).toString("base64url");
}
