/**
 * Workspace activity feed — write-side helper used across modules plus the
 * paginated read used by the dashboard and workspace pages.
 */
import type { ActivityAction, ActivityEntry, Paginated } from "@flowboard/shared";
import type { Prisma } from "@prisma/client";
import { prisma } from "../../lib/prisma";
import { domainEvents } from "../../lib/events";
import { toPublicUser } from "../../lib/serializers";
import { logger } from "../../lib/logger";

type ActivityRow = Awaited<ReturnType<typeof queryOne>>;

function queryOne(id: string) {
  return prisma.activityLog.findUniqueOrThrow({
    where: { id },
    include: { actor: { select: { id: true, name: true, avatarUrl: true } } },
  });
}

function serialize(row: NonNullable<ActivityRow>): ActivityEntry {
  return {
    id: row.id,
    workspaceId: row.workspaceId,
    actor: row.actor ? toPublicUser(row.actor) : null,
    action: row.action as ActivityAction,
    targetType: row.targetType,
    targetId: row.targetId,
    meta: (row.meta ?? {}) as Record<string, unknown>,
    createdAt: row.createdAt.toISOString(),
  };
}

/** Fire-and-forget: activity logging must never break the primary action. */
export function logActivity(input: {
  workspaceId: string;
  actorId: string | null;
  action: ActivityAction;
  targetType?: string;
  targetId?: string;
  meta?: Record<string, unknown>;
}): void {
  void prisma.activityLog
    .create({
      data: {
        workspaceId: input.workspaceId,
        actorId: input.actorId,
        action: input.action,
        targetType: input.targetType ?? null,
        targetId: input.targetId ?? null,
        meta: (input.meta ?? {}) as Prisma.InputJsonValue,
      },
      include: { actor: { select: { id: true, name: true, avatarUrl: true } } },
    })
    .then((row) => domainEvents.emit("activity:new", serialize(row)))
    .catch((error: unknown) =>
      logger.warn("Activity log write failed", {
        action: input.action,
        error: error instanceof Error ? error.message : String(error),
      }),
    );
}

export async function listActivity(
  workspaceId: string,
  cursor: string | undefined,
  limit: number,
): Promise<Paginated<ActivityEntry>> {
  const rows = await prisma.activityLog.findMany({
    where: { workspaceId },
    include: { actor: { select: { id: true, name: true, avatarUrl: true } } },
    orderBy: { createdAt: "desc" },
    take: limit + 1,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
  });
  const page = rows.slice(0, limit);
  return {
    items: page.map(serialize),
    nextCursor: rows.length > limit ? (page[page.length - 1]?.id ?? null) : null,
  };
}
