/**
 * Minimal structured logger — leveled, timestamped, JSON in production
 * (machine-parseable on Render) and colorized lines in development.
 */
import { isProd } from "../config/env";

type Level = "debug" | "info" | "warn" | "error";

const LEVEL_WEIGHT: Record<Level, number> = { debug: 10, info: 20, warn: 30, error: 40 };
const MIN_LEVEL: Level = isProd ? "info" : "debug";

const COLORS: Record<Level, string> = {
  debug: "[90m",
  info: "[36m",
  warn: "[33m",
  error: "[31m",
};
const RESET = "[0m";

function write(level: Level, message: string, context?: Record<string, unknown>): void {
  if (LEVEL_WEIGHT[level] < LEVEL_WEIGHT[MIN_LEVEL]) return;
  const time = new Date().toISOString();
  if (isProd) {
    const line = JSON.stringify({ time, level, message, ...context });
    (level === "error" ? process.stderr : process.stdout).write(`${line}\n`);
    return;
  }
  const suffix = context && Object.keys(context).length > 0 ? ` ${JSON.stringify(context)}` : "";
  const line = `${COLORS[level]}${time} [${level.toUpperCase().padEnd(5)}]${RESET} ${message}${suffix}\n`;
  (level === "error" ? process.stderr : process.stdout).write(line);
}

export const logger = {
  debug: (message: string, context?: Record<string, unknown>) => write("debug", message, context),
  info: (message: string, context?: Record<string, unknown>) => write("info", message, context),
  warn: (message: string, context?: Record<string, unknown>) => write("warn", message, context),
  error: (message: string, context?: Record<string, unknown>) => write("error", message, context),
};
