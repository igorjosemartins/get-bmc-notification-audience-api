import "dotenv/config";

function requireEnv(name: string): string {
  const value = process.env[name];
  
  if (!value) throw new Error(`Missing required environment variable: ${name}`);
  
  return value;
}

export const config = {
  port: Number(process.env.PORT ?? 3000),
  log: {
    level: process.env.LOG_LEVEL ?? "info",
    file: process.env.LOG_FILE ?? "logs/api.log",
    bodyMaxLength: Number(process.env.LOG_BODY_MAX_LENGTH ?? 5000),
  },
  google: {
    clientId: requireEnv("GOOGLE_CLIENT_ID"),
    allowedDomain: requireEnv("GOOGLE_ALLOWED_DOMAIN"),
  },
  // Comma separated list of front-end origins allowed to call the API
  corsOrigins: (process.env.CORS_ORIGINS ?? "").split(",").map(origin => origin.trim()).filter(Boolean),
  stellantis: {
    baseUrl: requireEnv("STELLANTIS_BASE_URL"),
    authKey: requireEnv("STELLANTIS_AUTH_KEY"),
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
