/**
 * File & folder routes — docs/API.md §Files. Two routers mounted under
 * /workspaces/:workspaceId: /files and /folders.
 */
import { Router } from "express";
import { z } from "zod";
import {
  confirmUploadSchema,
  createFolderSchema,
  idSchema,
  signUploadSchema,
  updateFileSchema,
  updateFolderSchema,
} from "@flowboard/shared";
import { requireAuth, callerId } from "../../middleware/auth";
import { membership, requireWorkspace } from "../../middleware/rbac";
import { uploadLimiter } from "../../middleware/rateLimit";
import { validate, validatedQuery } from "../../middleware/validate";
import * as service from "./files.service";

const listQuerySchema = z.object({ folderId: idSchema.optional() });

export const filesRouter: Router = Router({ mergeParams: true });
filesRouter.use(requireAuth);

filesRouter.get(
  "/",
  requireWorkspace("content.view"),
  validate(listQuerySchema, "query"),
  async (req, res) => {
    const { folderId } = validatedQuery<z.infer<typeof listQuerySchema>>(req);
    res.json(await service.listContents(membership(req).workspaceId, folderId ?? null));
  },
);

filesRouter.post(
  "/sign",
  requireWorkspace("file.upload"),
  uploadLimiter,
  validate(signUploadSchema),
  (req, res) => {
    res.json({ upload: service.signUpload(membership(req).workspaceId) });
  },
);

filesRouter.post(
  "/",
  requireWorkspace("file.upload"),
  validate(confirmUploadSchema),
  async (req, res) => {
    res.status(201).json({
      file: await service.confirmUpload(callerId(req), membership(req).workspaceId, req.body),
    });
  },
);

filesRouter.patch(
  "/:fileId",
  requireWorkspace("file.manage"),
  validate(updateFileSchema),
  async (req, res) => {
    await service.updateFile(membership(req).workspaceId, req.params.fileId as string, req.body);
    res.json({ ok: true });
  },
);

filesRouter.delete("/:fileId", requireWorkspace("file.manage"), async (req, res) => {
  await service.deleteFile(callerId(req), membership(req).workspaceId, req.params.fileId as string);
  res.json({ ok: true });
});

export const foldersRouter: Router = Router({ mergeParams: true });
foldersRouter.use(requireAuth);

foldersRouter.post(
  "/",
  requireWorkspace("file.manage"),
  validate(createFolderSchema),
  async (req, res) => {
    res.status(201).json({
      folder: await service.createFolder(callerId(req), membership(req).workspaceId, req.body),
    });
  },
);

foldersRouter.patch(
  "/:folderId",
  requireWorkspace("file.manage"),
  validate(updateFolderSchema),
  async (req, res) => {
    await service.updateFolder(membership(req).workspaceId, req.params.folderId as string, req.body);
    res.json({ ok: true });
  },
);

foldersRouter.delete("/:folderId", requireWorkspace("file.manage"), async (req, res) => {
  await service.deleteFolder(membership(req).workspaceId, req.params.folderId as string);
  res.json({ ok: true });
});
