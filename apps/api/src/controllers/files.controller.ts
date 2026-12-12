/**
 * HTTP controller for workspace files and folders.
 */
import type { Request, Response } from "express";
import { callerId } from "../middleware/auth";
import { membership } from "../middleware/rbac";
import { validatedQuery } from "../middleware/validate";
import * as filesService from "../services/files/files.service";
import { sendSuccess } from "../utils/response";

export async function listContents(req: Request, res: Response): Promise<void> {
  const { folderId } = validatedQuery<{ folderId?: string }>(req);
  const contents = await filesService.listContents(
    membership(req).workspaceId,
    folderId ?? null,
  );
  sendSuccess(res, contents);
}

export function signUpload(req: Request, res: Response): void {
  sendSuccess(res, { upload: filesService.signUpload(membership(req).workspaceId) });
}

export async function confirmUpload(req: Request, res: Response): Promise<void> {
  const file = await filesService.confirmUpload(
    callerId(req),
    membership(req).workspaceId,
    req.body,
  );
  sendSuccess(res, { file }, "File uploaded", 201);
}

export async function updateFile(req: Request, res: Response): Promise<void> {
  await filesService.updateFile(
    membership(req).workspaceId,
    req.params.fileId as string,
    req.body,
  );
  sendSuccess(res, { ok: true }, "File updated");
}

export async function deleteFile(req: Request, res: Response): Promise<void> {
  await filesService.deleteFile(
    callerId(req),
    membership(req).workspaceId,
    req.params.fileId as string,
  );
  sendSuccess(res, { ok: true }, "File deleted");
}

export async function createFolder(req: Request, res: Response): Promise<void> {
  const folder = await filesService.createFolder(
    callerId(req),
    membership(req).workspaceId,
    req.body,
  );
  sendSuccess(res, { folder }, "Folder created", 201);
}

export async function updateFolder(req: Request, res: Response): Promise<void> {
  await filesService.updateFolder(
    membership(req).workspaceId,
    req.params.folderId as string,
    req.body,
  );
  sendSuccess(res, { ok: true }, "Folder updated");
}

export async function deleteFolder(req: Request, res: Response): Promise<void> {
  await filesService.deleteFolder(membership(req).workspaceId, req.params.folderId as string);
  sendSuccess(res, { ok: true }, "Folder deleted");
}
