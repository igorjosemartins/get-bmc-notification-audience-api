import { pino } from "pino";
import { config } from "./config.js";

// Writes every log line (JSON) both to the terminal and to the log file
export const logger = pino({
  level: config.log.level,
  transport: {
    targets: [
      { target: "pino/file", level: config.log.level, options: { destination: 1 } },
      { target: "pino/file", level: config.log.level, options: { destination: config.log.file, mkdir: true } },
    ],
  },
});

// Response bodies can be huge (e.g. the whole club members list), so they are cut at `LOG_BODY_MAX_LENGTH`
export function truncateBody(body: unknown) {
  const text = typeof body === "string" ? body : JSON.stringify(body) ?? "";
  const max = config.log.bodyMaxLength;

  return text.length > max ? `${text.slice(0, max)}... [truncated, ${text.length} chars]` : text;
}
