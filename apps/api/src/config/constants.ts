/**
 * Server-side constants: security parameters, token TTLs, rate limits, and
 * operational thresholds.
 */
export const ACCESS_TOKEN_TTL_SECONDS = 15 * 60;
export const REFRESH_TOKEN_TTL_DAYS = 30;
export const REFRESH_COOKIE_NAME = "fb_refresh";

export const BCRYPT_ROUNDS = 12;
export const EMAIL_VERIFY_TTL_MS = 24 * 60 * 60 * 1000;
export const PASSWORD_RESET_TTL_MS = 60 * 60 * 1000;
export const OAUTH_STATE_TTL = "10m";

export const JSON_BODY_LIMIT = "2mb";
export const SHUTDOWN_TIMEOUT_MS = 10_000;

export const RATE_LIMITS = {
  globalPerMinute: 300,
  authPerMinute: 10,
  uploadPerMinute: 30,
  windowMs: 60 * 1000,
} as const;
