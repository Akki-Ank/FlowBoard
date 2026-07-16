/**
 * Versioned API router — feature module routers mount here as they exist.
 * Paths follow docs/API.md exactly.
 */
import { Router } from "express";
import { authRouter } from "./modules/auth/auth.routes";

export const apiRouter: Router = Router();

apiRouter.use("/auth", authRouter);
