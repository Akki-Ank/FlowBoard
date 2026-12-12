/**
 * File & folder routes mounted under /api/v1/workspaces/:workspaceId/files and /folders.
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
import * as controller from "../controllers/files.controller";
import { requireAuth } from "../middleware/auth";
import { uploadLimiter } from "../middleware/rate-limit";
import { requireWorkspace } from "../middleware/rbac";
import { validate } from "../middleware/validate";

const listQuerySchema = z.object({ folderId: idSchema.optional() });

export const filesRouter: Router = Router({ mergeParams: true });
filesRouter.use(requireAuth);

filesRouter.get(
  "/",
  requireWorkspace("content.view"),
  validate(listQuerySchema, "query"),
  controller.listContents,
);
filesRouter.post(
  "/sign",
  requireWorkspace("file.upload"),
  uploadLimiter,
  validate(signUploadSchema),
  controller.signUpload,
);
filesRouter.post(
  "/",
  requireWorkspace("file.upload"),
  validate(confirmUploadSchema),
  controller.confirmUpload,
);
filesRouter.patch(
  "/:fileId",
  requireWorkspace("file.manage"),
  validate(updateFileSchema),
  controller.updateFile,
);
filesRouter.delete("/:fileId", requireWorkspace("file.manage"), controller.deleteFile);

export const foldersRouter: Router = Router({ mergeParams: true });
foldersRouter.use(requireAuth);

foldersRouter.post(
  "/",
  requireWorkspace("file.manage"),
  validate(createFolderSchema),
  controller.createFolder,
);
foldersRouter.patch(
  "/:folderId",
  requireWorkspace("file.manage"),
  validate(updateFolderSchema),
  controller.updateFolder,
);
foldersRouter.delete("/:folderId", requireWorkspace("file.manage"), controller.deleteFolder);
