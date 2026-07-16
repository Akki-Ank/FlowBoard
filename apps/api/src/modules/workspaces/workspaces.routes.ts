/**
 * Workspace routes — docs/API.md §Workspaces. Public invite preview aside,
 * everything requires auth; mutation routes layer RBAC on top.
 */
import { Router } from "express";
import { z } from "zod";
import {
  createWorkspaceSchema,
  cursorPaginationSchema,
  joinByCodeSchema,
  updateWorkspaceSchema,
} from "@flowboard/shared";
import { requireAuth, callerId } from "../../middleware/auth";
import { requireWorkspace } from "../../middleware/rbac";
import { validate, validatedQuery } from "../../middleware/validate";
import * as service from "./workspaces.service";
import { listActivity } from "../activity/activity.service";
import { verifyAccessToken } from "../../lib/jwt";

export const workspacesRouter: Router = Router();

// Public invite preview (works signed-out; personalizes when a bearer is present).
workspacesRouter.get("/invite/:token", async (req, res) => {
  let userId: string | null = null;
  const header = req.headers.authorization;
  if (header?.startsWith("Bearer ")) {
    try {
      userId = verifyAccessToken(header.slice("Bearer ".length)).sub;
    } catch {
      userId = null;
    }
  }
  res.json(await service.invitePreview(req.params.token as string, userId));
});

workspacesRouter.use(requireAuth);

const listQuerySchema = z.object({
  filter: z.enum(["active", "archived", "trash"]).default("active"),
});

workspacesRouter.get("/", validate(listQuerySchema, "query"), async (req, res) => {
  const { filter } = validatedQuery<z.infer<typeof listQuerySchema>>(req);
  res.json({ workspaces: await service.listMine(callerId(req), filter) });
});

workspacesRouter.post("/", validate(createWorkspaceSchema), async (req, res) => {
  res.status(201).json({ workspace: await service.createWorkspace(callerId(req), req.body) });
});

workspacesRouter.post("/join", validate(joinByCodeSchema), async (req, res) => {
  res.json({ workspace: await service.joinByCode(callerId(req), req.body.code) });
});

workspacesRouter.post("/invite/:token/accept", async (req, res) => {
  res.json({ workspace: await service.acceptInvite(callerId(req), req.params.token as string) });
});

workspacesRouter.get("/:workspaceId", async (req, res) => {
  res.json({ workspace: await service.getWorkspace(callerId(req), req.params.workspaceId as string) });
});

workspacesRouter.patch(
  "/:workspaceId",
  requireWorkspace("workspace.editSettings"),
  validate(updateWorkspaceSchema),
  async (req, res) => {
    res.json({
      workspace: await service.updateWorkspace(callerId(req), req.params.workspaceId as string, req.body),
    });
  },
);

workspacesRouter.delete("/:workspaceId", requireWorkspace("workspace.delete"), async (req, res) => {
  await service.softDelete(callerId(req), req.params.workspaceId as string);
  res.json({ ok: true });
});

workspacesRouter.post("/:workspaceId/restore", async (req, res) => {
  await service.restore(callerId(req), req.params.workspaceId as string);
  res.json({ ok: true });
});

workspacesRouter.delete("/:workspaceId/permanent", async (req, res) => {
  await service.permanentDelete(callerId(req), req.params.workspaceId as string);
  res.json({ ok: true });
});

workspacesRouter.post("/:workspaceId/pin", requireWorkspace("content.view"), async (req, res) => {
  res.json({ pinned: await service.togglePin(callerId(req), req.params.workspaceId as string) });
});

workspacesRouter.post("/:workspaceId/favorite", requireWorkspace("content.view"), async (req, res) => {
  res.json({ favorited: await service.toggleFavorite(callerId(req), req.params.workspaceId as string) });
});

workspacesRouter.post("/:workspaceId/archive", requireWorkspace("content.view"), async (req, res) => {
  res.json({ archived: await service.toggleArchive(callerId(req), req.params.workspaceId as string) });
});

workspacesRouter.post(
  "/:workspaceId/join-code/rotate",
  requireWorkspace("workspace.rotateJoinCode"),
  async (req, res) => {
    res.json(await service.rotateJoinCode(callerId(req), req.params.workspaceId as string));
  },
);

workspacesRouter.get(
  "/:workspaceId/activity",
  requireWorkspace("content.view"),
  validate(cursorPaginationSchema, "query"),
  async (req, res) => {
    const { cursor, limit } = validatedQuery<z.infer<typeof cursorPaginationSchema>>(req);
    res.json(await listActivity(req.params.workspaceId as string, cursor, limit));
  },
);
