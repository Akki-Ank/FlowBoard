/**
 * HTTP controller for workspaces, invites, flags, and activity feeds.
 */
import type { Request, Response } from "express";
import type { z } from "zod";
import type { cursorPaginationSchema } from "@flowboard/shared";
import { callerId, optionalUserId } from "../middleware/auth";
import { validatedQuery } from "../middleware/validate";
import { listActivity } from "../services/collaboration/activity.service";
import * as workspacesService from "../services/workspaces/workspaces.service";
import { sendSuccess } from "../utils/response";

export async function previewInvite(req: Request, res: Response): Promise<void> {
  const preview = await workspacesService.invitePreview(
    req.params.token as string,
    optionalUserId(req),
  );
  sendSuccess(res, preview);
}

export async function listMine(req: Request, res: Response): Promise<void> {
  const { filter } = validatedQuery<{ filter: workspacesService.WorkspaceFilter }>(req);
  const workspaces = await workspacesService.listMine(callerId(req), filter);
  sendSuccess(res, { workspaces });
}

export async function createWorkspace(req: Request, res: Response): Promise<void> {
  const workspace = await workspacesService.createWorkspace(callerId(req), req.body);
  sendSuccess(res, { workspace }, "Workspace created", 201);
}

export async function joinByCode(req: Request, res: Response): Promise<void> {
  const workspace = await workspacesService.joinByCode(callerId(req), req.body.code);
  sendSuccess(res, { workspace }, "Joined workspace");
}

export async function acceptInvite(req: Request, res: Response): Promise<void> {
  const workspace = await workspacesService.acceptInvite(
    callerId(req),
    req.params.token as string,
  );
  sendSuccess(res, { workspace }, "Invite accepted");
}

export async function getWorkspace(req: Request, res: Response): Promise<void> {
  const workspace = await workspacesService.getWorkspace(
    callerId(req),
    req.params.workspaceId as string,
  );
  sendSuccess(res, { workspace });
}

export async function updateWorkspace(req: Request, res: Response): Promise<void> {
  const workspace = await workspacesService.updateWorkspace(
    callerId(req),
    req.params.workspaceId as string,
    req.body,
  );
  sendSuccess(res, { workspace }, "Workspace updated");
}

export async function softDelete(req: Request, res: Response): Promise<void> {
  await workspacesService.softDelete(callerId(req), req.params.workspaceId as string);
  sendSuccess(res, { ok: true }, "Workspace moved to trash");
}

export async function restore(req: Request, res: Response): Promise<void> {
  await workspacesService.restore(callerId(req), req.params.workspaceId as string);
  sendSuccess(res, { ok: true }, "Workspace restored");
}

export async function permanentDelete(req: Request, res: Response): Promise<void> {
  await workspacesService.permanentDelete(callerId(req), req.params.workspaceId as string);
  sendSuccess(res, { ok: true }, "Workspace permanently deleted");
}

export async function togglePin(req: Request, res: Response): Promise<void> {
  const pinned = await workspacesService.togglePin(
    callerId(req),
    req.params.workspaceId as string,
  );
  sendSuccess(res, { pinned });
}

export async function toggleFavorite(req: Request, res: Response): Promise<void> {
  const favorited = await workspacesService.toggleFavorite(
    callerId(req),
    req.params.workspaceId as string,
  );
  sendSuccess(res, { favorited });
}

export async function toggleArchive(req: Request, res: Response): Promise<void> {
  const archived = await workspacesService.toggleArchive(
    callerId(req),
    req.params.workspaceId as string,
  );
  sendSuccess(res, { archived });
}

export async function rotateJoinCode(req: Request, res: Response): Promise<void> {
  const tokens = await workspacesService.rotateJoinCode(
    callerId(req),
    req.params.workspaceId as string,
  );
  sendSuccess(res, tokens, "Join code rotated");
}

export async function getActivity(req: Request, res: Response): Promise<void> {
  const { cursor, limit } = validatedQuery<z.infer<typeof cursorPaginationSchema>>(req);
  const activity = await listActivity(req.params.workspaceId as string, cursor, limit);
  sendSuccess(res, activity);
}
