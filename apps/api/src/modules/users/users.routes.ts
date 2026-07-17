/**
 * Current-user routes — docs/API.md §Users.
 */
import { Router } from "express";
import { z } from "zod";
import {
  changePasswordSchema,
  deleteAccountSchema,
  updateProfileSchema,
} from "@flowboard/shared";
import { requireAuth, callerId } from "../../middleware/auth";
import { uploadLimiter } from "../../middleware/rateLimit";
import { validate } from "../../middleware/validate";
import { signUpload } from "../../lib/cloudinary";
import * as service from "./users.service";

export const usersRouter: Router = Router();
usersRouter.use(requireAuth);

usersRouter.get("/me", async (req, res) => {
  res.json(await service.getMe(callerId(req)));
});

// Personal avatar/banner uploads aren't workspace content, so they get
// their own signed-upload endpoint instead of the workspace files one.
usersRouter.post("/me/avatar/sign", uploadLimiter, (req, res) => {
  res.json({ upload: signUpload(`user-${callerId(req)}`) });
});

usersRouter.patch("/me", validate(updateProfileSchema), async (req, res) => {
  res.json({ user: await service.updateMe(callerId(req), req.body) });
});

usersRouter.patch("/me/password", validate(changePasswordSchema), async (req, res) => {
  await service.changePassword(callerId(req), req.body);
  res.json({ ok: true });
});

usersRouter.get("/me/oauth", async (req, res) => {
  res.json({ accounts: await service.connectedAccounts(callerId(req)) });
});

const providerParam = z.object({ provider: z.enum(["google", "github"]) });

usersRouter.delete("/me/oauth/:provider", validate(providerParam, "params"), async (req, res) => {
  const provider = (req.params.provider as string).toUpperCase() as "GOOGLE" | "GITHUB";
  await service.unlinkAccount(callerId(req), provider);
  res.json({ ok: true });
});

usersRouter.get("/me/export", async (req, res) => {
  const data = await service.exportData(callerId(req));
  res.setHeader("Content-Disposition", 'attachment; filename="flowboard-export.json"');
  res.json(data);
});

usersRouter.delete("/me", validate(deleteAccountSchema), async (req, res) => {
  await service.deleteAccount(callerId(req), req.body.password);
  res.json({ ok: true });
});
