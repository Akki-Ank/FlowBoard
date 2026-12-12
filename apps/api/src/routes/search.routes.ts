/**
 * Global search routes mounted at /api/v1/search.
 */
import { Router } from "express";
import { searchSchema } from "@flowboard/shared";
import * as controller from "../controllers/search.controller";
import { requireAuth } from "../middleware/auth";
import { validate } from "../middleware/validate";

export const searchRouter: Router = Router();
searchRouter.use(requireAuth);

searchRouter.get("/", validate(searchSchema, "query"), controller.search);
