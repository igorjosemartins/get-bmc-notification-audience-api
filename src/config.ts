import "dotenv/config";

function requireEnv(name: string): string {
  const value = process.env[name];
  
  if (!value) throw new Error(`Missing required environment variable: ${name}`);
  
  return value;
}

export const config = {
  port: Number(process.env.PORT ?? 3000),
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
