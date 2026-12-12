/**
 * Rate limiting tiers using express-rate-limit.
 */
import rateLimit from "express-rate-limit";
import type { Request } from "express";
import type { ApiErrorShape } from "@flowboard/shared";
import { RATE_LIMITS } from "../config/constants";

const envelope = (message: string): ApiErrorShape => ({
  success: false,
  data: null,
  message,
  error: { code: "RATE_LIMITED", message },
});

/** Global per-IP rate limit across the API. */
export const globalLimiter = rateLimit({
  windowMs: RATE_LIMITS.windowMs,
  limit: RATE_LIMITS.globalPerMinute,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: envelope("Too many requests — slow down a moment"),
});

/** Tighter per-IP rate limit for credential endpoints. */
export const authLimiter = rateLimit({
  windowMs: RATE_LIMITS.windowMs,
  limit: RATE_LIMITS.authPerMinute,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: envelope("Too many attempts — try again in a minute"),
});

/** Per-user upload signing limit (falls back to IP before auth resolves). */
export const uploadLimiter = rateLimit({
  windowMs: RATE_LIMITS.windowMs,
  limit: RATE_LIMITS.uploadPerMinute,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  keyGenerator: (req: Request) =>
    (req as Request & { userId?: string }).userId ?? req.ip ?? "anonymous",
  message: envelope("Upload limit reached — try again shortly"),
});
