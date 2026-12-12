/**
 * HTTP controller for boards, snapshots, exports, and bulk canvas objects.
 */
import type { Request, Response } from "express";
import { callerId } from "../middleware/auth";
import { membership } from "../middleware/rbac";
import { validatedQuery } from "../middleware/validate";
import * as boardsService from "../services/boards/boards.service";
import { liveObjects, replaceObjects } from "../services/boards/objects.service";
import { sendSuccess } from "../utils/response";

export async function listBoards(req: Request, res: Response): Promise<void> {
  const { filter } = validatedQuery<{ filter: "active" | "trash" }>(req);
  const boards = await boardsService.listBoards(membership(req).workspaceId, filter);
  sendSuccess(res, { boards });
}

export async function createBoard(req: Request, res: Response): Promise<void> {
  const board = await boardsService.createBoard(
    callerId(req),
    membership(req).workspaceId,
    req.body,
  );
  sendSuccess(res, { board }, "Board created", 201);
}

export async function getBoard(req: Request, res: Response): Promise<void> {
  const board = await boardsService.getBoard(req.params.boardId as string);
  sendSuccess(res, { board });
}

export async function updateBoard(req: Request, res: Response): Promise<void> {
  const board = await boardsService.updateBoard(
    callerId(req),
    req.params.boardId as string,
    req.body,
  );
  sendSuccess(res, { board }, "Board updated");
}

export async function softDeleteBoard(req: Request, res: Response): Promise<void> {
  const ctx = membership(req);
  await boardsService.softDeleteBoard(callerId(req), ctx.boardId as string, ctx.workspaceId);
  sendSuccess(res, { ok: true }, "Board moved to trash");
}

export async function restoreBoard(req: Request, res: Response): Promise<void> {
  const ctx = membership(req);
  await boardsService.restoreBoard(callerId(req), ctx.boardId as string, ctx.workspaceId);
  sendSuccess(res, { ok: true }, "Board restored");
}

export async function permanentDeleteBoard(req: Request, res: Response): Promise<void> {
  await boardsService.permanentDeleteBoard(req.params.boardId as string);
  sendSuccess(res, { ok: true }, "Board permanently deleted");
}

export async function duplicateBoard(req: Request, res: Response): Promise<void> {
  const ctx = membership(req);
  const board = await boardsService.duplicateBoard(
    callerId(req),
    ctx.boardId as string,
    ctx.workspaceId,
  );
  sendSuccess(res, { board }, "Board duplicated", 201);
}

export async function listVersions(req: Request, res: Response): Promise<void> {
  const versions = await boardsService.listVersions(req.params.boardId as string);
  sendSuccess(res, { versions });
}

export async function createVersion(req: Request, res: Response): Promise<void> {
  await boardsService.createVersion(callerId(req), req.params.boardId as string, req.body.label);
  sendSuccess(res, { ok: true }, "Version saved", 201);
}

export async function restoreVersion(req: Request, res: Response): Promise<void> {
  const ctx = membership(req);
  const objects = await boardsService.restoreVersion(
    callerId(req),
    ctx.boardId as string,
    ctx.workspaceId,
    req.params.versionId as string,
  );
  sendSuccess(res, { objects }, "Version restored");
}

export async function exportBoard(req: Request, res: Response): Promise<void> {
  const board = await boardsService.getBoard(req.params.boardId as string);
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="${board.title.replace(/[^\w\- ]/g, "")}.flowboard.json"`,
  );
  sendSuccess(res, { format: "flowboard-board/v1", board }, "Board exported");
}

export async function replaceBoardObjects(req: Request, res: Response): Promise<void> {
  const boardId = req.params.boardId as string;
  const objects = (req.body.objects as Array<Record<string, unknown>>).map((object) => ({
    ...object,
    boardId,
  }));
  const saved = await replaceObjects(boardId, callerId(req), objects as never);
  sendSuccess(res, { objects: saved }, "Objects replaced");
}

export async function getBoardObjects(req: Request, res: Response): Promise<void> {
  const objects = await liveObjects(req.params.boardId as string);
  sendSuccess(res, { objects });
}
