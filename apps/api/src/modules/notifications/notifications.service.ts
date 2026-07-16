/**
 * Notification creation + inbox reads. Creation respects the recipient's
 * notification preferences and never notifies the actor about themselves.
 */
import type { NotificationInfo, NotificationType, Paginated } from "@flowboard/shared";
import { prisma } from "../../lib/prisma";
import { domainEvents } from "../../lib/events";
import { mergePreferences, toPublicUser } from "../../lib/serializers";
import { ApiError } from "../../lib/errors";

const PREFERENCE_KEY: Record<NotificationType, keyof ReturnType<typeof mergePreferences>["notifications"]> = {
  MENTION: "mentions",
  COMMENT: "comments",
  COMMENT_REPLY: "comments",
  INVITE: "invites",
  ROLE_CHANGE: "workspaceActivity",
  WORKSPACE_JOIN: "workspaceActivity",
};

interface NotificationRow {
  id: string;
  type: string;
  title: string;
  body: string;
  link: string | null;
  actor: { id: string; name: string; avatarUrl: string | null } | null;
  readAt: Date | null;
  createdAt: Date;
}

function serialize(row: NotificationRow): NotificationInfo {
  return {
    id: row.id,
    type: row.type as NotificationType,
    title: row.title,
    body: row.body,
    link: row.link,
    actor: row.actor ? toPublicUser(row.actor) : null,
    read: row.readAt !== null,
    createdAt: row.createdAt.toISOString(),
  };
}

export async function notify(input: {
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  link?: string;
  actorId?: string | null;
}): Promise<void> {
  if (input.actorId && input.actorId === input.userId) return;

  const recipient = await prisma.user.findUnique({
    where: { id: input.userId },
    select: { preferences: true },
  });
  if (!recipient) return;
  if (!mergePreferences(recipient.preferences).notifications[PREFERENCE_KEY[input.type]]) return;

  const row = await prisma.notification.create({
    data: {
      userId: input.userId,
      type: input.type,
      title: input.title,
      body: input.body,
      link: input.link ?? null,
      actorId: input.actorId ?? null,
    },
    include: { actor: { select: { id: true, name: true, avatarUrl: true } } },
  });
  domainEvents.emit("notification:new", { userId: input.userId, notification: serialize(row) });
}

export async function listNotifications(
  userId: string,
  options: { cursor?: string; limit: number; unreadOnly: boolean },
): Promise<Paginated<NotificationInfo>> {
  const rows = await prisma.notification.findMany({
    where: { userId, ...(options.unreadOnly ? { readAt: null } : {}) },
    include: { actor: { select: { id: true, name: true, avatarUrl: true } } },
    orderBy: { createdAt: "desc" },
    take: options.limit + 1,
    ...(options.cursor ? { cursor: { id: options.cursor }, skip: 1 } : {}),
  });
  const page = rows.slice(0, options.limit);
  return {
    items: page.map(serialize),
    nextCursor: rows.length > options.limit ? (page[page.length - 1]?.id ?? null) : null,
  };
}

export async function unreadCount(userId: string): Promise<number> {
  return prisma.notification.count({ where: { userId, readAt: null } });
}

export async function markRead(userId: string, notificationId: string): Promise<void> {
  const result = await prisma.notification.updateMany({
    where: { id: notificationId, userId, readAt: null },
    data: { readAt: new Date() },
  });
  if (result.count === 0) {
    const exists = await prisma.notification.findFirst({ where: { id: notificationId, userId } });
    if (!exists) throw ApiError.notFound("Notification not found");
  }
}

export async function markAllRead(userId: string): Promise<void> {
  await prisma.notification.updateMany({
    where: { userId, readAt: null },
    data: { readAt: new Date() },
  });
}

export async function remove(userId: string, notificationId: string): Promise<void> {
  const result = await prisma.notification.deleteMany({ where: { id: notificationId, userId } });
  if (result.count === 0) throw ApiError.notFound("Notification not found");
}
