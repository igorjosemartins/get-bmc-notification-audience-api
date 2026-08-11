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
};
