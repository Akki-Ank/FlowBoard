/**
 * Board lifecycle: CRUD with trash, duplication, templates, version history.
 */
import type {
  BoardBackground,
  BoardDetail,
  BoardSummary,
  BoardTemplate,
  BoardVersionInfo,
  BoardObject as SharedBoardObject,
} from "@flowboard/shared";
import type { Board, Prisma, User } from "@prisma/client";
import { nanoid } from "nanoid";
import { prisma } from "../../lib/prisma";
import { ApiError } from "../../lib/errors";
import { domainEvents } from "../../lib/events";
import { toPublicUser } from "../../lib/serializers";
import { logActivity } from "../activity/activity.service";
import { captureVersion, liveObjects, replaceObjects, toSharedObject } from "./objects.service";
import { templateObjects } from "./templates";

type BoardRow = Board & { createdBy: Pick<User, "id" | "name" | "avatarUrl"> | null };

const createdByInclude = {
  createdBy: { select: { id: true, name: true, avatarUrl: true } },
} as const;

function toSummary(board: BoardRow): BoardSummary {
  return {
    id: board.id,
    workspaceId: board.workspaceId,
    title: board.title,
    description: board.description,
    icon: board.icon,
    thumbnailUrl: board.thumbnailUrl,
    createdBy: board.createdBy ? toPublicUser(board.createdBy) : null,
    lastEditedAt: board.lastEditedAt.toISOString(),
    deletedAt: board.deletedAt?.toISOString() ?? null,
    createdAt: board.createdAt.toISOString(),
  };
}

function backgroundOf(board: Board): BoardBackground {
  const raw = (board.background ?? {}) as Partial<BoardBackground>;
  return {
    color: raw.color ?? "#101116",
    grid: raw.grid ?? "dots",
    gridSize: raw.gridSize ?? 24,
  };
}

export async function listBoards(workspaceId: string, filter: "active" | "trash"): Promise<BoardSummary[]> {
  const boards = await prisma.board.findMany({
    where: { workspaceId, deletedAt: filter === "trash" ? { not: null } : null },
    include: createdByInclude,
    orderBy: { lastEditedAt: "desc" },
  });
  return boards.map(toSummary);
}

export async function createBoard(
  userId: string,
  workspaceId: string,
  input: { title: string; description?: string; template: BoardTemplate },
): Promise<BoardSummary> {
  const board = await prisma.board.create({
    data: {
      workspaceId,
      title: input.title,
      description: input.description ?? null,
      createdById: userId,
    },
    include: createdByInclude,
  });
  const objects = templateObjects(input.template, board.id, userId);
  if (objects.length > 0) {
    await prisma.boardObject.createMany({ data: objects });
  }
  logActivity({
    workspaceId,
    actorId: userId,
    action: "BOARD_CREATED",
    targetType: "board",
    targetId: board.id,
    meta: { title: board.title, template: input.template },
  });
  return toSummary(board);
}

export async function getBoard(boardId: string): Promise<BoardDetail> {
  const board = await prisma.board.findFirst({
    where: { id: boardId, deletedAt: null },
    include: createdByInclude,
  });
  if (!board) throw ApiError.notFound("Board not found");
  return {
    ...toSummary(board),
    background: backgroundOf(board),
    objects: await liveObjects(boardId),
  };
}

export async function updateBoard(
  userId: string,
  boardId: string,
  input: Partial<{
    title: string;
    description: string | null;
    icon: string | null;
    thumbnailUrl: string | null;
    background: BoardBackground;
  }>,
): Promise<BoardSummary> {
  const { background, ...rest } = input;
  const board = await prisma.board.update({
    where: { id: boardId },
    data: {
      ...rest,
      ...(background ? { background: background as unknown as Prisma.InputJsonValue } : {}),
    },
    include: createdByInclude,
  });
  if (input.title) {
    logActivity({
      workspaceId: board.workspaceId,
      actorId: userId,
      action: "BOARD_RENAMED",
      targetType: "board",
      targetId: boardId,
      meta: { title: input.title },
    });
  }
  if (input.title || input.background) {
    domainEvents.emit("board:meta", {
      boardId,
      workspaceId: board.workspaceId,
      title: input.title,
      background: input.background,
    });
  }
  return toSummary(board);
}

export async function softDeleteBoard(userId: string, boardId: string, workspaceId: string): Promise<void> {
  const board = await prisma.board.update({
    where: { id: boardId },
    data: { deletedAt: new Date() },
  });
  logActivity({
    workspaceId,
    actorId: userId,
    action: "BOARD_DELETED",
    targetType: "board",
    targetId: boardId,
    meta: { title: board.title },
  });
  domainEvents.emit("board:meta", { boardId, workspaceId, deleted: true });
}

export async function restoreBoard(userId: string, boardId: string, workspaceId: string): Promise<void> {
  const result = await prisma.board.updateMany({
    where: { id: boardId, deletedAt: { not: null } },
    data: { deletedAt: null },
  });
  if (result.count === 0) throw ApiError.notFound("Board not found in trash");
  logActivity({ workspaceId, actorId: userId, action: "BOARD_RESTORED", targetType: "board", targetId: boardId });
}

export async function permanentDeleteBoard(boardId: string): Promise<void> {
  await prisma.board.delete({ where: { id: boardId } });
}

export async function duplicateBoard(userId: string, boardId: string, workspaceId: string): Promise<BoardSummary> {
  const source = await prisma.board.findFirst({ where: { id: boardId, deletedAt: null } });
  if (!source) throw ApiError.notFound("Board not found");
  const objects = await liveObjects(boardId);

  const copy = await prisma.board.create({
    data: {
      workspaceId,
      title: `${source.title} (copy)`,
      description: source.description,
      icon: source.icon,
      background: source.background as Prisma.InputJsonValue,
      createdById: userId,
    },
    include: createdByInclude,
  });
  if (objects.length > 0) {
    await prisma.boardObject.createMany({
      data: objects.map((object) => ({
        ...object,
        id: `dup_${nanoid(20)}`,
        boardId: copy.id,
        createdById: userId,
        updatedAt: undefined,
        data: object.data as Prisma.InputJsonValue,
      })),
    });
  }
  logActivity({
    workspaceId,
    actorId: userId,
    action: "BOARD_DUPLICATED",
    targetType: "board",
    targetId: copy.id,
    meta: { from: boardId },
  });
  return toSummary(copy);
}

// ---------------------------------------------------------------------------
// Versions
// ---------------------------------------------------------------------------

export async function listVersions(boardId: string): Promise<BoardVersionInfo[]> {
  const versions = await prisma.boardVersion.findMany({
    where: { boardId },
    include: createdByInclude,
    orderBy: { createdAt: "desc" },
  });
  return versions.map((version) => ({
    id: version.id,
    label: version.label,
    objectCount: version.objectCount,
    createdBy: version.createdBy ? toPublicUser(version.createdBy) : null,
    createdAt: version.createdAt.toISOString(),
  }));
}

export async function createVersion(userId: string, boardId: string, label?: string): Promise<void> {
  await captureVersion(boardId, userId, label ?? null);
}

export async function restoreVersion(
  userId: string,
  boardId: string,
  workspaceId: string,
  versionId: string,
): Promise<SharedBoardObject[]> {
  const version = await prisma.boardVersion.findFirst({ where: { id: versionId, boardId } });
  if (!version) throw ApiError.notFound("Version not found");
  // Safety net: snapshot the present before rewinding to the past.
  await captureVersion(boardId, userId, "Before restore");
  const objects = version.snapshot as unknown as SharedBoardObject[];
  const restored = await replaceObjects(boardId, userId, objects);
  logActivity({
    workspaceId,
    actorId: userId,
    action: "VERSION_RESTORED",
    targetType: "board",
    targetId: boardId,
  });
  return restored;
}

export { toSharedObject };
