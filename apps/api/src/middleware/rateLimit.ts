/**
 * Rate limiting tiers (docs/API.md §Rate limits). Uses express-rate-limit's
 * in-memory store per instance; limits are per-IP (per-user for uploads).
 */
import rateLimit from "express-rate-limit";
import type { Request } from "express";

const envelope = (message: string) => ({ error: { code: "RATE_LIMITED", message } });

/** 300 requests/minute per IP across the whole API. */
export const globalLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 300,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: envelope("Too many requests — slow down a moment"),
});

/** 10 requests/minute per IP on credential endpoints. */
export const authLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: envelope("Too many attempts — try again in a minute"),
});

/** 30 uploads/minute per user (falls back to IP before auth resolves). */
export const uploadLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 30,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  keyGenerator: (req: Request) => (req as Request & { userId?: string }).userId ?? req.ip ?? "anonymous",
  message: envelope("Upload limit reached — try again shortly"),
});
