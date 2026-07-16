/**
 * Board routes — docs/API.md §Boards. Two mounts:
 *  - workspaceBoardsRouter at /workspaces/:workspaceId/boards (list/create)
 *  - boardsRouter at /boards/:boardId (everything else)
 */
import { Router } from "express";
import { z } from "zod";
import {
  boardObjectSchema,
  createBoardSchema,
  createVersionSchema,
  updateBoardSchema,
} from "@flowboard/shared";
import { requireAuth, callerId } from "../../middleware/auth";
import { membership, requireBoard, requireWorkspace } from "../../middleware/rbac";
import { validate, validatedQuery } from "../../middleware/validate";
import * as service from "./boards.service";
import { liveObjects, replaceObjects } from "./objects.service";

export const workspaceBoardsRouter: Router = Router({ mergeParams: true });
workspaceBoardsRouter.use(requireAuth);

const listQuerySchema = z.object({ filter: z.enum(["active", "trash"]).default("active") });

workspaceBoardsRouter.get(
  "/",
  requireWorkspace("content.view"),
  validate(listQuerySchema, "query"),
  async (req, res) => {
    const { filter } = validatedQuery<z.infer<typeof listQuerySchema>>(req);
    res.json({ boards: await service.listBoards(membership(req).workspaceId, filter) });
  },
);

workspaceBoardsRouter.post(
  "/",
  requireWorkspace("board.create"),
  validate(createBoardSchema),
  async (req, res) => {
    res.status(201).json({
      board: await service.createBoard(callerId(req), membership(req).workspaceId, req.body),
    });
  },
);

export const boardsRouter: Router = Router();
boardsRouter.use(requireAuth);

boardsRouter.get("/:boardId", requireBoard("content.view"), async (req, res) => {
  res.json({ board: await service.getBoard(req.params.boardId as string) });
});

boardsRouter.patch(
  "/:boardId",
  requireBoard("board.edit"),
  validate(updateBoardSchema),
  async (req, res) => {
    res.json({ board: await service.updateBoard(callerId(req), req.params.boardId as string, req.body) });
  },
);

boardsRouter.delete("/:boardId", requireBoard("board.delete"), async (req, res) => {
  const ctx = membership(req);
  await service.softDeleteBoard(callerId(req), ctx.boardId as string, ctx.workspaceId);
  res.json({ ok: true });
});

boardsRouter.post("/:boardId/restore", requireBoard("board.edit"), async (req, res) => {
  const ctx = membership(req);
  await service.restoreBoard(callerId(req), ctx.boardId as string, ctx.workspaceId);
  res.json({ ok: true });
});

boardsRouter.delete("/:boardId/permanent", requireBoard("board.delete"), async (req, res) => {
  await service.permanentDeleteBoard(req.params.boardId as string);
  res.json({ ok: true });
});

boardsRouter.post("/:boardId/duplicate", requireBoard("board.create"), async (req, res) => {
  const ctx = membership(req);
  res.status(201).json({
    board: await service.duplicateBoard(callerId(req), ctx.boardId as string, ctx.workspaceId),
  });
});

// Version history --------------------------------------------------------

boardsRouter.get("/:boardId/versions", requireBoard("content.view"), async (req, res) => {
  res.json({ versions: await service.listVersions(req.params.boardId as string) });
});

boardsRouter.post(
  "/:boardId/versions",
  requireBoard("board.edit"),
  validate(createVersionSchema),
  async (req, res) => {
    await service.createVersion(callerId(req), req.params.boardId as string, req.body.label);
    res.status(201).json({ ok: true });
  },
);

boardsRouter.post(
  "/:boardId/versions/:versionId/restore",
  requireBoard("board.edit"),
  async (req, res) => {
    const ctx = membership(req);
    const objects = await service.restoreVersion(
      callerId(req),
      ctx.boardId as string,
      ctx.workspaceId,
      req.params.versionId as string,
    );
    res.json({ objects });
  },
);

// Export / bulk import ----------------------------------------------------

boardsRouter.get("/:boardId/export", requireBoard("content.view"), async (req, res) => {
  const board = await service.getBoard(req.params.boardId as string);
  res.setHeader("Content-Disposition", `attachment; filename="${board.title.replace(/[^\w\- ]/g, "")}.flowboard.json"`);
  res.json({ format: "flowboard-board/v1", board });
});

const bulkObjectsSchema = z.object({
  objects: z.array(boardObjectSchema.omit({ boardId: true })).max(5000),
});

boardsRouter.put(
  "/:boardId/objects",
  requireBoard("canvas.edit"),
  validate(bulkObjectsSchema),
  async (req, res) => {
    const boardId = req.params.boardId as string;
    const objects = (req.body.objects as Array<Record<string, unknown>>).map((object) => ({
      ...object,
      boardId,
    }));
    res.json({
      objects: await replaceObjects(boardId, callerId(req), objects as never),
    });
  },
);

// Live objects read (used by reconnect rebase) ----------------------------

boardsRouter.get("/:boardId/objects", requireBoard("content.view"), async (req, res) => {
  res.json({ objects: await liveObjects(req.params.boardId as string) });
});
