/**
 * Auth routes mounted at /api/v1/auth.
 */
import { Router } from "express";
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  verifyEmailSchema,
} from "@flowboard/shared";
import * as controller from "../controllers/auth.controller";
import { requireAuth } from "../middleware/auth";
import { authLimiter } from "../middleware/rate-limit";
import { validate } from "../middleware/validate";

export const authRouter: Router = Router();

authRouter.post("/register", authLimiter, validate(registerSchema), controller.register);
authRouter.post("/login", authLimiter, validate(loginSchema), controller.login);
authRouter.post("/refresh", controller.refresh);
authRouter.post("/logout", controller.logout);

authRouter.post("/verify-email", authLimiter, validate(verifyEmailSchema), controller.verifyEmail);
authRouter.post("/resend-verification", requireAuth, authLimiter, controller.resendVerification);
authRouter.post("/forgot-password", authLimiter, validate(forgotPasswordSchema), controller.forgotPassword);
authRouter.post("/reset-password", authLimiter, validate(resetPasswordSchema), controller.resetPassword);

authRouter.get("/google", controller.googleStart);
authRouter.get("/google/callback", controller.googleCallback);
authRouter.get("/github", controller.githubStart);
authRouter.get("/github/callback", controller.githubCallback);

authRouter.get("/sessions", requireAuth, controller.listSessions);
authRouter.delete("/sessions/:sessionId", requireAuth, controller.revokeSession);
authRouter.delete("/sessions", requireAuth, controller.revokeOtherSessions);
