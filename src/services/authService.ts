import type { FastifyBaseLogger } from "fastify";
import { config } from "../config.js";
import { signSessionToken, verifyPassword } from "../helpers/authHelper.js";
import { clearLoginFailures, getLoginBlockSeconds, registerLoginFailure } from "../helpers/loginAttempts.js";
import { TooManyRequestsError, UnauthorizedError } from "../helpers/httpErrors.js";

// Email + shared password login. Returns a session token valid for `sessionHours`
export function loginWithPassword(email: string, password: string, ip: string, log: FastifyBaseLogger) {
  const passwordLogin = config.auth.password;

  if (!passwordLogin) throw new UnauthorizedError("Password login is disabled.");

  const blockSeconds = getLoginBlockSeconds(ip, passwordLogin.maxFailedAttempts);

  if (blockSeconds) {
    log.warn({ email, ip }, "password login blocked: too many wrong passwords");
    throw new TooManyRequestsError(`Too many wrong passwords. Try again in ${Math.ceil(blockSeconds / 60)} minutes.`, blockSeconds);
  }

  if (!verifyPassword(password, passwordLogin.hash)) {
    registerLoginFailure(ip, passwordLogin.failedAttemptsWindowMinutes);
    log.warn({ email, ip }, "password login failed: wrong password");
    throw new UnauthorizedError("Invalid email or password.", "INVALID_CREDENTIALS");
  }

  clearLoginFailures(ip);

  const { token, payload } = signSessionToken(email, passwordLogin.sessionHours, passwordLogin.tokenSecret);

  log.info({ email, ip }, "password login succeeded");

  return { token, expiresAt: new Date(payload.exp * 1000).toISOString(), user: { email } };
}
