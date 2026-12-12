/**
 * Central error handling — normalizes all errors into
 * `{ success: false, data: null, message, error: { code, message, details? } }`.
 */
import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import { Prisma } from "@prisma/client";
import type { ApiErrorShape } from "@flowboard/shared";
import { ApiError } from "../utils/errors";
import { logger } from "../utils/logger";
import { isProd } from "../config/env";

function sendError(
  res: Response,
  status: number,
  code: string,
  message: string,
  details?: unknown,
): void {
  const payload: ApiErrorShape = {
    success: false,
    data: null,
    message,
    error: { code, message, ...(details !== undefined ? { details } : {}) },
  };
  res.status(status).json(payload);
}

export function notFoundHandler(req: Request, res: Response): void {
  sendError(res, 404, "NOT_FOUND", `No route for ${req.method} ${req.path}`);
}

export function errorHandler(
  err: unknown,
  req: Request,
  res: Response,
  // Express identifies error middleware by arity — the 4th param must exist.
  _next: NextFunction,
): void {
  if (err instanceof ApiError) {
    sendError(res, err.status, err.code, err.message, err.details);
    return;
  }

  if (err instanceof ZodError) {
    sendError(
      res,
      400,
      "VALIDATION",
      "Invalid request data",
      err.issues.map((issue) => ({ path: issue.path.join("."), message: issue.message })),
    );
    return;
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === "P2002") {
      sendError(res, 409, "CONFLICT", "A record with that value already exists");
      return;
    }
    if (err.code === "P2025") {
      sendError(res, 404, "NOT_FOUND", "Record not found");
      return;
    }
  }

  const rawMessage = err instanceof Error ? err.message : String(err);
  logger.error("Unhandled error", {
    method: req.method,
    path: req.path,
    message: rawMessage,
    stack: !isProd && err instanceof Error ? err.stack : undefined,
  });
  sendError(
    res,
    500,
    "INTERNAL",
    isProd ? "Something went wrong on our side" : rawMessage,
  );
}
