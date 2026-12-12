/**
 * Board routes:
 *  - workspaceBoardsRouter at /api/v1/workspaces/:workspaceId/boards
 *  - boardsRouter at /api/v1/boards
 */
import { Router } from "express";
import { z } from "zod";
import {
  boardObjectSchema,
  createBoardSchema,
  createVersionSchema,
  updateBoardSchema,
} from "@flowboard/shared";
import * as controller from "../controllers/boards.controller";
import { requireAuth } from "../middleware/auth";
import { requireBoard, requireWorkspace } from "../middleware/rbac";
import { validate } from "../middleware/validate";

const listQuerySchema = z.object({ filter: z.enum(["active", "trash"]).default("active") });
const bulkObjectsSchema = z.object({
  objects: z.array(boardObjectSchema.omit({ boardId: true })).max(5000),
});

export const workspaceBoardsRouter: Router = Router({ mergeParams: true });
workspaceBoardsRouter.use(requireAuth);

workspaceBoardsRouter.get(
  "/",
  requireWorkspace("content.view"),
  validate(listQuerySchema, "query"),
  controller.listBoards,
);
workspaceBoardsRouter.post(
  "/",
  requireWorkspace("board.create"),
  validate(createBoardSchema),
  controller.createBoard,
);

export const boardsRouter: Router = Router();
boardsRouter.use(requireAuth);

boardsRouter.get("/:boardId", requireBoard("content.view"), controller.getBoard);
boardsRouter.patch(
  "/:boardId",
  requireBoard("board.edit"),
  validate(updateBoardSchema),
  controller.updateBoard,
);
boardsRouter.delete("/:boardId", requireBoard("board.delete"), controller.softDeleteBoard);
boardsRouter.post("/:boardId/restore", requireBoard("board.edit"), controller.restoreBoard);
boardsRouter.delete(
  "/:boardId/permanent",
  requireBoard("board.delete"),
  controller.permanentDeleteBoard,
);
boardsRouter.post("/:boardId/duplicate", requireBoard("board.create"), controller.duplicateBoard);

boardsRouter.get("/:boardId/versions", requireBoard("content.view"), controller.listVersions);
boardsRouter.post(
  "/:boardId/versions",
  requireBoard("board.edit"),
  validate(createVersionSchema),
  controller.createVersion,
);
boardsRouter.post(
  "/:boardId/versions/:versionId/restore",
  requireBoard("board.edit"),
  controller.restoreVersion,
);

boardsRouter.get("/:boardId/export", requireBoard("content.view"), controller.exportBoard);
boardsRouter.put(
  "/:boardId/objects",
  requireBoard("canvas.edit"),
  validate(bulkObjectsSchema),
  controller.replaceBoardObjects,
);
boardsRouter.get("/:boardId/objects", requireBoard("content.view"), controller.getBoardObjects);
