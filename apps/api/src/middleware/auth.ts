/**
 * Bearer-token authentication middleware.
 */
import type { NextFunction, Request, RequestHandler, Response } from "express";
import { ApiError } from "../utils/errors";
import { verifyAccessToken } from "../utils/jwt";

export const requireAuth: RequestHandler = (req: Request, _res: Response, next: NextFunction) => {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    next(ApiError.unauthorized());
    return;
  }
  const { sub } = verifyAccessToken(header.slice("Bearer ".length));
  req.userId = sub;
  next();
};

/** Optional bearer check for mixed public/authenticated endpoints. */
export function optionalUserId(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) return null;
  try {
    return verifyAccessToken(header.slice("Bearer ".length)).sub;
  } catch {
    return null;
  }
}

/** The verified caller id — only call behind `requireAuth`. */
export function callerId(req: Request): string {
  if (!req.userId) throw ApiError.unauthorized();
  return req.userId;
}
