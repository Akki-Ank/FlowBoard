/**
 * Canvas object persistence — shared write path for realtime ops and REST
 * bulk import/restore. Server timestamps win; deletes write tombstones.
 */
import type { BoardObject as SharedBoardObject, BoardOp } from "@flowboard/shared";
import { LIMITS, REALTIME_TUNING } from "@flowboard/shared";
import type { BoardObject as DbBoardObject, Prisma } from "@prisma/client";
import { logger } from "../../utils/logger";
import { prisma } from "../../utils/prisma";
import { kv } from "../../utils/redis";

export function toSharedObject(row: DbBoardObject): SharedBoardObject {
  return {
    id: row.id,
    boardId: row.boardId,
    type: row.type,
    x: row.x,
    y: row.y,
    rotation: row.rotation,
    width: row.width,
    height: row.height,
    zIndex: row.zIndex,
    groupId: row.groupId,
    frameId: row.frameId,
    locked: row.locked,
    data: (row.data ?? {}) as SharedBoardObject["data"],
    createdById: row.createdById,
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function liveObjects(boardId: string): Promise<SharedBoardObject[]> {
  const rows = await prisma.boardObject.findMany({
    where: { boardId, deletedAt: null },
    orderBy: { zIndex: "asc" },
  });
  return rows.map(toSharedObject);
}

/** Apply a batch of ops atomically. Ops against tombstoned objects are dropped. */
export async function applyOps(boardId: string, userId: string, ops: BoardOp[]): Promise<void> {
  await prisma.$transaction(async (tx) => {
    for (const op of ops) {
      switch (op.kind) {
        case "create": {
          const { id, data, ...rest } = op.object;
          const owner = await tx.boardObject.findUnique({ where: { id }, select: { boardId: true } });
          if (owner && owner.boardId !== boardId) break;
          await tx.boardObject.upsert({
            where: { id },
            create: {
              id,
              boardId,
              type: rest.type,
              x: rest.x,
              y: rest.y,
              rotation: rest.rotation,
              width: rest.width,
              height: rest.height,
              zIndex: rest.zIndex,
              groupId: rest.groupId,
              frameId: rest.frameId,
              locked: rest.locked,
              data: data as Prisma.InputJsonValue,
              createdById: userId,
            },
            update: { deletedAt: null, data: data as Prisma.InputJsonValue, x: rest.x, y: rest.y },
          });
          break;
        }
        case "update": {
          const existing = await tx.boardObject.findUnique({
            where: { id: op.id },
            select: { boardId: true, deletedAt: true, data: true },
          });
          if (!existing || existing.boardId !== boardId || existing.deletedAt) break;
          const { data: patchData, ...patchRest } = op.patch;
          await tx.boardObject.update({
            where: { id: op.id },
            data: {
              ...patchRest,
              ...(patchData
                ? {
                    data: {
                      ...(existing.data as Record<string, unknown>),
                      ...patchData,
                    } as Prisma.InputJsonValue,
                  }
                : {}),
            },
          });
          break;
        }
        case "delete": {
          await tx.boardObject.updateMany({
            where: { id: op.id, boardId },
            data: { deletedAt: new Date() },
          });
          break;
        }
        case "reorder": {
          await tx.boardObject.updateMany({
            where: { id: op.id, boardId, deletedAt: null },
            data: { zIndex: op.zIndex },
          });
          break;
        }
      }
    }
    await tx.board.update({ where: { id: boardId }, data: { lastEditedAt: new Date() } });
  });

  scheduleVersionSnapshot(boardId, userId);
}

/** Replace the entire object set (version restore / JSON import). */
export async function replaceObjects(
  boardId: string,
  userId: string,
  objects: Omit<SharedBoardObject, "updatedAt" | "createdById">[],
): Promise<SharedBoardObject[]> {
  await prisma.$transaction([
    prisma.boardObject.deleteMany({ where: { boardId } }),
    prisma.boardObject.createMany({
      data: objects.map((object) => ({
        id: object.id,
        boardId,
        type: object.type,
        x: object.x,
        y: object.y,
        rotation: object.rotation,
        width: object.width,
        height: object.height,
        zIndex: object.zIndex,
        groupId: object.groupId,
        frameId: object.frameId,
        locked: object.locked,
        data: object.data as Prisma.InputJsonValue,
        createdById: userId,
      })),
    }),
    prisma.board.update({ where: { id: boardId }, data: { lastEditedAt: new Date() } }),
  ]);
  return liveObjects(boardId);
}

function scheduleVersionSnapshot(boardId: string, userId: string): void {
  void (async () => {
    const lockKey = `versionlock:${boardId}`;
    const acquired = await kv.setnx(
      lockKey,
      "1",
      REALTIME_TUNING.versionSnapshotIntervalMs / 1000,
    );
    if (!acquired) return;
    await captureVersion(boardId, userId, null);
  })().catch((error: unknown) =>
    logger.warn("Autosave snapshot failed", {
      boardId,
      error: error instanceof Error ? error.message : String(error),
    }),
  );
}

export async function captureVersion(
  boardId: string,
  userId: string | null,
  label: string | null,
): Promise<void> {
  const objects = await liveObjects(boardId);
  await prisma.boardVersion.create({
    data: {
      boardId,
      snapshot: objects as unknown as Prisma.InputJsonValue,
      objectCount: objects.length,
      label,
      createdById: userId,
    },
  });
  const stale = await prisma.boardVersion.findMany({
    where: { boardId },
    orderBy: { createdAt: "desc" },
    skip: LIMITS.boardVersionsKept,
    select: { id: true },
  });
  if (stale.length > 0) {
    await prisma.boardVersion.deleteMany({ where: { id: { in: stale.map((v) => v.id) } } });
  }
}
