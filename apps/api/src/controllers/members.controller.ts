/**
 * HTTP controller for workspace members, roles, and ownership transfer.
 */
import type { Request, Response } from "express";
import { callerId } from "../middleware/auth";
import { membership } from "../middleware/rbac";
import * as membersService from "../services/workspaces/members.service";
import { sendSuccess } from "../utils/response";

export async function listMembers(req: Request, res: Response): Promise<void> {
  const members = await membersService.listMembers(membership(req).workspaceId);
  sendSuccess(res, { members });
}

export async function changeRole(req: Request, res: Response): Promise<void> {
  const ctx = membership(req);
  await membersService.changeRole(
    callerId(req),
    ctx.role,
    ctx.workspaceId,
    req.params.targetUserId as string,
    req.body.role,
  );
  sendSuccess(res, { ok: true }, "Member role updated");
}

export async function removeMember(req: Request, res: Response): Promise<void> {
  const ctx = membership(req);
  await membersService.removeMember(
    callerId(req),
    ctx.role,
    ctx.workspaceId,
    req.params.targetUserId as string,
  );
  sendSuccess(res, { ok: true }, "Member removed");
}

export async function transferOwnership(req: Request, res: Response): Promise<void> {
  await membersService.transferOwnership(
    callerId(req),
    membership(req).workspaceId,
    req.body.userId,
  );
  sendSuccess(res, { ok: true }, "Ownership transferred");
}
