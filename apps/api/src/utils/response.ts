/**
 * Standardized HTTP response helper — wraps all successful API payloads in
 * `{ success: true, data, message }`.
 */
import type { Response } from "express";
import type { ApiSuccessResponse } from "@flowboard/shared";

export function sendSuccess<T>(
  res: Response,
  data: T,
  message = "OK",
  status = 200,
): void {
  const body: ApiSuccessResponse<T> = { success: true, data, message };
  res.status(status).json(body);
}
