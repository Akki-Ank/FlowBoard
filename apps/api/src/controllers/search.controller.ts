/**
 * HTTP controller for workspace-scoped global search.
 */
import type { Request, Response } from "express";
import type { z } from "zod";
import type { searchSchema } from "@flowboard/shared";
import { callerId } from "../middleware/auth";
import { validatedQuery } from "../middleware/validate";
import * as searchService from "../services/users/search.service";
import { sendSuccess } from "../utils/response";

export async function search(req: Request, res: Response): Promise<void> {
  const { q } = validatedQuery<z.infer<typeof searchSchema>>(req);
  const results = await searchService.searchAll(callerId(req), q);
  sendSuccess(res, results);
}
