/**
 * Bearer-token authentication. Verifies the access JWT and attaches the
 * caller's user id to the request for downstream middleware and services.
 */
import type { NextFunction, Request, RequestHandler, Response } from "express";
import { ApiError } from "../lib/errors";
import { verifyAccessToken } from "../lib/jwt";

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

/** The verified caller id — only call behind `requireAuth`. */
export function callerId(req: Request): string {
  if (!req.userId) throw ApiError.unauthorized();
  return req.userId;
}
