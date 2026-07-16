/**
 * Auth routes — docs/API.md §Auth. Express 5 forwards rejected promises to
 * the error middleware, so async controllers mount directly.
 */
import { Router } from "express";
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  verifyEmailSchema,
} from "@flowboard/shared";
import { validate } from "../../middleware/validate";
import { authLimiter } from "../../middleware/rateLimit";
import { requireAuth } from "../../middleware/auth";
import * as controller from "./auth.controller";

export const authRouter: Router = Router();

// Credentials (rate-limited: they accept guesses)
authRouter.post("/register", authLimiter, validate(registerSchema), controller.register);
authRouter.post("/login", authLimiter, validate(loginSchema), controller.login);
authRouter.post("/refresh", controller.refresh);
authRouter.post("/logout", controller.logout);

// Email verification & password reset
authRouter.post("/verify-email", authLimiter, validate(verifyEmailSchema), controller.verifyEmail);
authRouter.post("/resend-verification", requireAuth, authLimiter, controller.resendVerification);
authRouter.post("/forgot-password", authLimiter, validate(forgotPasswordSchema), controller.forgotPassword);
authRouter.post("/reset-password", authLimiter, validate(resetPasswordSchema), controller.resetPassword);

// OAuth
authRouter.get("/google", controller.googleStart);
authRouter.get("/google/callback", controller.googleCallback);
authRouter.get("/github", controller.githubStart);
authRouter.get("/github/callback", controller.githubCallback);

// Sessions
authRouter.get("/sessions", requireAuth, controller.listSessions);
authRouter.delete("/sessions/:sessionId", requireAuth, controller.revokeSession);
authRouter.delete("/sessions", requireAuth, controller.revokeOtherSessions);
