/**
 * HTTP controller for current-user profile, security, OAuth accounts, and export.
 */
import type { Request, Response } from "express";
import { callerId } from "../middleware/auth";
import * as usersService from "../services/users/users.service";
import { signUpload } from "../utils/cloudinary";
import { sendSuccess } from "../utils/response";

export async function getMe(req: Request, res: Response): Promise<void> {
  const data = await usersService.getMe(callerId(req));
  sendSuccess(res, data);
}

export function signAvatar(req: Request, res: Response): void {
  sendSuccess(res, { upload: signUpload(`user-${callerId(req)}`) });
}

export async function updateMe(req: Request, res: Response): Promise<void> {
  const user = await usersService.updateMe(callerId(req), req.body);
  sendSuccess(res, { user }, "Profile updated");
}

export async function changePassword(req: Request, res: Response): Promise<void> {
  await usersService.changePassword(callerId(req), req.body);
  sendSuccess(res, { ok: true }, "Password updated");
}

export async function listConnectedAccounts(req: Request, res: Response): Promise<void> {
  const accounts = await usersService.connectedAccounts(callerId(req));
  sendSuccess(res, { accounts });
}

export async function unlinkAccount(req: Request, res: Response): Promise<void> {
  const provider = (req.params.provider as string).toUpperCase() as "GOOGLE" | "GITHUB";
  await usersService.unlinkAccount(callerId(req), provider);
  sendSuccess(res, { ok: true }, "Account unlinked");
}

export async function exportData(req: Request, res: Response): Promise<void> {
  const data = await usersService.exportData(callerId(req));
  res.setHeader("Content-Disposition", 'attachment; filename="flowboard-export.json"');
  sendSuccess(res, data, "Export generated");
}

export async function deleteAccount(req: Request, res: Response): Promise<void> {
  await usersService.deleteAccount(callerId(req), req.body.password);
  sendSuccess(res, { ok: true }, "Account deleted");
}
