// Wrong passwords per IP, kept in memory: the counter resets when the API restarts, and with more than one
// instance (e.g. Cloud Run scaling out) each instance counts on its own
const failures = new Map<string, { count: number; resetAt: number }>();

// Seconds until the IP can try again, or 0 when it is not blocked
export function getLoginBlockSeconds(ip: string, maxFailures: number) {
  const entry = getEntry(ip);

  return entry && entry.count >= maxFailures ? Math.ceil((entry.resetAt - Date.now()) / 1000) : 0;
}

export function registerLoginFailure(ip: string, windowMinutes: number) {
  const entry = getEntry(ip) ?? { count: 0, resetAt: Date.now() + windowMinutes * 60_000 };

  entry.count++;
  failures.set(ip, entry);
}

export function clearLoginFailures(ip: string) {
  failures.delete(ip);
}

function getEntry(ip: string) {
  const entry = failures.get(ip);

  if (entry && entry.resetAt <= Date.now()) {
    failures.delete(ip);
    return undefined;
  }

  return entry;
}
