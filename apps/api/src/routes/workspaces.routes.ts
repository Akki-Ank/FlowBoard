/**
 * Workspace routes mounted at /api/v1/workspaces.
 */
import { Router } from "express";
import { z } from "zod";
import {
  createWorkspaceSchema,
  cursorPaginationSchema,
  joinByCodeSchema,
  updateWorkspaceSchema,
} from "@flowboard/shared";
import * as controller from "../controllers/workspaces.controller";
import { requireAuth } from "../middleware/auth";
import { requireWorkspace } from "../middleware/rbac";
import { validate } from "../middleware/validate";

export const workspacesRouter: Router = Router();

const listQuerySchema = z.object({
  filter: z.enum(["active", "archived", "trash"]).default("active"),
});

workspacesRouter.get("/invite/:token", controller.previewInvite);

workspacesRouter.use(requireAuth);

workspacesRouter.get("/", validate(listQuerySchema, "query"), controller.listMine);
workspacesRouter.post("/", validate(createWorkspaceSchema), controller.createWorkspace);
workspacesRouter.post("/join", validate(joinByCodeSchema), controller.joinByCode);
workspacesRouter.post("/invite/:token/accept", controller.acceptInvite);

workspacesRouter.get("/:workspaceId", controller.getWorkspace);
workspacesRouter.patch(
  "/:workspaceId",
  requireWorkspace("workspace.editSettings"),
  validate(updateWorkspaceSchema),
  controller.updateWorkspace,
);
workspacesRouter.delete("/:workspaceId", requireWorkspace("workspace.delete"), controller.softDelete);
workspacesRouter.post("/:workspaceId/restore", controller.restore);
workspacesRouter.delete("/:workspaceId/permanent", controller.permanentDelete);

workspacesRouter.post("/:workspaceId/pin", requireWorkspace("content.view"), controller.togglePin);
workspacesRouter.post(
  "/:workspaceId/favorite",
  requireWorkspace("content.view"),
  controller.toggleFavorite,
);
workspacesRouter.post(
  "/:workspaceId/archive",
  requireWorkspace("content.view"),
  controller.toggleArchive,
);
workspacesRouter.post(
  "/:workspaceId/join-code/rotate",
  requireWorkspace("workspace.rotateJoinCode"),
  controller.rotateJoinCode,
);
workspacesRouter.get(
  "/:workspaceId/activity",
  requireWorkspace("content.view"),
  validate(cursorPaginationSchema, "query"),
  controller.getActivity,
);
