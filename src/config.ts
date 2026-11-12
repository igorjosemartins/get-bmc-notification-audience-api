import "dotenv/config";

function requireEnv(name: string, hint?: string): string {
  const value = process.env[name];

  if (!value) throw new Error(`Missing required environment variable: ${name}${hint ? ` (${hint})` : ""}`);
  
  return value;
}

// Local development only: skips the Google login and treats every request as this user.
// Requires an explicit NODE_ENV=development, since Node leaves NODE_ENV undefined by default
const authDevBypassEmail = process.env.NODE_ENV === "development" ? process.env.AUTH_DEV_BYPASS_EMAIL || undefined : undefined;

// Email + shared password login (POST /auth/login), enabled only with PASSWORD_LOGIN_ENABLED=true (any other value,
// or none, keeps it disabled). Then the Google vars become optional.
// Generate PASSWORD_LOGIN_HASH and SESSION_TOKEN_SECRET with `npm run hash-password`
const passwordLoginEnabled = process.env.PASSWORD_LOGIN_ENABLED?.trim() === "true";

function passwordLoginConfig() {
  const hash = requireEnv("PASSWORD_LOGIN_HASH", "generate it with `npm run hash-password`");

  if (!/^scrypt:[\w-]+:[\w-]+$/.test(hash)) throw new Error("PASSWORD_LOGIN_HASH has an invalid format, generate it with `npm run hash-password`");

  const tokenSecret = requireEnv("SESSION_TOKEN_SECRET", "generate it with `npm run hash-password`");

  if (tokenSecret.length < 32) throw new Error("SESSION_TOKEN_SECRET must have at least 32 characters");

  return {
    hash,
    // Only emails of this domain can log in (e.g. "digitalbot.com.br", without "@")
    emailDomain: requireEnv("PASSWORD_LOGIN_EMAIL_DOMAIN").replace(/^@/, "").toLowerCase(),
    tokenSecret,
    sessionHours: 8,
    // Wrong passwords allowed per IP in the window before POST /auth/login answers 429
    maxFailedAttempts: 5,
    failedAttemptsWindowMinutes: 15,
  };
}

// Google is optional when another login is available (dev bypass or password login)
const googleRequired = !authDevBypassEmail && !passwordLoginEnabled;

export const config = {
  port: Number(process.env.PORT ?? 3000),
  log: {
    level: process.env.LOG_LEVEL ?? "info",
    file: process.env.LOG_FILE ?? "logs/api.log",
    bodyMaxLength: Number(process.env.LOG_BODY_MAX_LENGTH ?? 5000),
  },
  // Number of proxies in front of the API (e.g. 1 on Cloud Run), so request.ip is the client's real IP for the
  // login attempt limit. Keep 0 when the API is reached directly: otherwise X-Forwarded-For could be forged
  trustProxyHops: Number(process.env.TRUST_PROXY_HOPS ?? 0),
  auth: {
    devBypassEmail: authDevBypassEmail,
    password: passwordLoginEnabled ? passwordLoginConfig() : undefined,
  },
  google: {
    // Empty clientId = Google login disabled (only possible when another login is available)
    clientId: googleRequired ? requireEnv("GOOGLE_CLIENT_ID") : process.env.GOOGLE_CLIENT_ID ?? "",
    allowedDomain: googleRequired ? requireEnv("GOOGLE_ALLOWED_DOMAIN") : process.env.GOOGLE_ALLOWED_DOMAIN ?? "",
  },
  // Comma separated list of front-end origins allowed to call the API
  corsOrigins: (process.env.CORS_ORIGINS ?? "").split(",").map(origin => origin.trim()).filter(Boolean),
  stellantis: {
    baseUrl: requireEnv("STELLANTIS_BASE_URL"),
    authKey: requireEnv("STELLANTIS_AUTH_KEY"),
  },
  // Opt-out API backed by a database: the current source of the opt-outs (GET/POST /OptOut, no authentication)
  optOut: {
    baseUrl: requireEnv("OPT_OUT_BASE_URL").replace(/\/+$/, ""),
  },
  // Redirect link API: clicks on the links sent in the notifications (GET /counts/{hashId}, no authentication)
  redirectLink: {
    baseUrl: requireEnv("REDIRECT_LINK_BASE_URL").replace(/\/+$/, ""),
  },
  blip: {
    baseUrl: requireEnv("BLIP_BASE_URL"),
    fiatAuthKey: requireEnv("BLIP_FIAT_ROUTER_KEY"),
    jeepAuthKey: requireEnv("BLIP_JEEP_ROUTER_KEY"),
    ramAuthKey: requireEnv("BLIP_RAM_ROUTER_KEY"),
    peugeotAuthKey: requireEnv("BLIP_PEUGEOT_ROUTER_KEY"),
    citroenAuthKey: requireEnv("BLIP_CITROEN_ROUTER_KEY"),
    dsAuthKey: requireEnv("BLIP_DS_ROUTER_KEY"),
    leapmotorAuthKey: requireEnv("BLIP_LEAPMOTOR_ROUTER_KEY"),
  }
};
