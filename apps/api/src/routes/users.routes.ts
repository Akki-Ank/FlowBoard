/**
 * Current-user routes mounted at /api/v1/users.
 */
import { Router } from "express";
import { z } from "zod";
import { changePasswordSchema, deleteAccountSchema, updateProfileSchema } from "@flowboard/shared";
import * as controller from "../controllers/users.controller";
import { requireAuth } from "../middleware/auth";
import { uploadLimiter } from "../middleware/rate-limit";
import { validate } from "../middleware/validate";

export const usersRouter: Router = Router();
usersRouter.use(requireAuth);

const providerParam = z.object({ provider: z.enum(["google", "github"]) });

usersRouter.get("/me", controller.getMe);
usersRouter.post("/me/avatar/sign", uploadLimiter, controller.signAvatar);
usersRouter.patch("/me", validate(updateProfileSchema), controller.updateMe);
usersRouter.patch("/me/password", validate(changePasswordSchema), controller.changePassword);
usersRouter.get("/me/oauth", controller.listConnectedAccounts);
usersRouter.delete("/me/oauth/:provider", validate(providerParam, "params"), controller.unlinkAccount);
usersRouter.get("/me/export", controller.exportData);
usersRouter.delete("/me", validate(deleteAccountSchema), controller.deleteAccount);
