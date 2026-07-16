/**
 * Workspace chat: messages, thread replies, mentions, reactions, pins.
 * Used by both REST routes and the realtime gateway (chat:send).
 */
import type { ChatAttachment, ChatMessageInfo, Paginated } from "@flowboard/shared";
import type { Prisma } from "@prisma/client";
import { prisma } from "../../lib/prisma";
import { ApiError } from "../../lib/errors";
import { domainEvents } from "../../lib/events";
import { toPublicUser } from "../../lib/serializers";
import { logActivity } from "../activity/activity.service";
import { notify } from "../notifications/notifications.service";

const messageInclude = {
  author: { select: { id: true, name: true, avatarUrl: true } },
  reactions: { select: { emoji: true, userId: true } },
  _count: { select: { replies: { where: { deletedAt: null } } } },
} as const;

type MessageRow = NonNullable<
  Awaited<ReturnType<typeof prisma.chatMessage.findFirst<{ include: typeof messageInclude }>>>
>;

function serialize(row: MessageRow, viewerId: string): ChatMessageInfo {
  const grouped = new Map<string, { count: number; mine: boolean }>();
  for (const reaction of row.reactions) {
    const entry = grouped.get(reaction.emoji) ?? { count: 0, mine: false };
    entry.count += 1;
    if (reaction.userId === viewerId) entry.mine = true;
    grouped.set(reaction.emoji, entry);
  }
  return {
    id: row.id,
    workspaceId: row.workspaceId,
    author: toPublicUser(row.author),
    body: row.deletedAt ? "" : row.body,
    parentId: row.parentId,
    replyCount: row._count.replies,
    attachments: (row.attachments ?? []) as unknown as ChatAttachment[],
    mentions: row.mentions,
    reactions: [...grouped.entries()].map(([emoji, info]) => ({
      emoji,
      count: info.count,
      reactedByMe: info.mine,
    })),
    pinned: row.pinnedAt !== null,
    editedAt: row.editedAt?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(),
  };
}

async function reserialize(messageId: string, viewerId: string): Promise<ChatMessageInfo> {
  const row = await prisma.chatMessage.findUniqueOrThrow({
    where: { id: messageId },
    include: messageInclude,
  });
  return serialize(row, viewerId);
}

export async function listMessages(
  viewerId: string,
  workspaceId: string,
  options: { cursor?: string; limit: number; parentId?: string | null; pinned?: boolean },
): Promise<Paginated<ChatMessageInfo>> {
  const rows = await prisma.chatMessage.findMany({
    where: {
      workspaceId,
      deletedAt: null,
      ...(options.pinned ? { pinnedAt: { not: null } } : { parentId: options.parentId ?? null }),
    },
    include: messageInclude,
    orderBy: { createdAt: "desc" },
    take: options.limit + 1,
    ...(options.cursor ? { cursor: { id: options.cursor }, skip: 1 } : {}),
  });
  const page = rows.slice(0, options.limit);
  return {
    items: page.map((row) => serialize(row, viewerId)).reverse(),
    nextCursor: rows.length > options.limit ? (page[page.length - 1]?.id ?? null) : null,
  };
}

export async function sendMessage(
  userId: string,
  workspaceId: string,
  input: {
    body: string;
    parentId?: string | null;
    attachments?: ChatAttachment[];
    mentions?: string[];
  },
): Promise<ChatMessageInfo> {
  if (input.parentId) {
    const parent = await prisma.chatMessage.findFirst({
      where: { id: input.parentId, workspaceId, deletedAt: null },
      select: { parentId: true },
    });
    if (!parent) throw ApiError.notFound("Thread not found");
    if (parent.parentId) throw ApiError.badRequest("Replies can't be nested further");
  }

  // Only notify mentioned users who are actually members here.
  const mentions = input.mentions?.length
    ? (
        await prisma.workspaceMember.findMany({
          where: { workspaceId, userId: { in: input.mentions } },
          select: { userId: true },
        })
      ).map((member) => member.userId)
    : [];

  const row = await prisma.chatMessage.create({
    data: {
      workspaceId,
      authorId: userId,
      body: input.body,
      parentId: input.parentId ?? null,
      attachments: (input.attachments ?? []) as unknown as Prisma.InputJsonValue,
      mentions,
    },
    include: messageInclude,
  });

  const workspace = await prisma.workspace.findUniqueOrThrow({
    where: { id: workspaceId },
    select: { name: true },
  });
  await Promise.all(
    mentions.map((mentionedId) =>
      notify({
        userId: mentionedId,
        type: "MENTION",
        title: "You were mentioned",
        body: `${row.author.name} mentioned you in ${workspace.name}`,
        link: `/w/${workspaceId}/chat`,
        actorId: userId,
      }),
    ),
  );

  const message = serialize(row, userId);
  domainEvents.emit("chat:new", message);
  return message;
}

export async function editMessage(userId: string, messageId: string, body: string): Promise<ChatMessageInfo> {
  const existing = await prisma.chatMessage.findFirst({ where: { id: messageId, deletedAt: null } });
  if (!existing) throw ApiError.notFound("Message not found");
  if (existing.authorId !== userId) throw ApiError.forbidden("Only the author can edit a message");
  await prisma.chatMessage.update({
    where: { id: messageId },
    data: { body, editedAt: new Date() },
  });
  const message = await reserialize(messageId, userId);
  domainEvents.emit("chat:updated", message);
  return message;
}

export async function deleteMessage(userId: string, isModerator: boolean, messageId: string): Promise<void> {
  const existing = await prisma.chatMessage.findFirst({ where: { id: messageId, deletedAt: null } });
  if (!existing) throw ApiError.notFound("Message not found");
  if (existing.authorId !== userId && !isModerator) throw ApiError.forbidden();
  await prisma.chatMessage.update({
    where: { id: messageId },
    data: { deletedAt: new Date(), pinnedAt: null, pinnedById: null },
  });
  domainEvents.emit("chat:deleted", {
    workspaceId: existing.workspaceId,
    messageId,
    parentId: existing.parentId,
  });
}

export async function setPinned(
  userId: string,
  workspaceId: string,
  messageId: string,
  pinned: boolean,
): Promise<ChatMessageInfo> {
  const existing = await prisma.chatMessage.findFirst({
    where: { id: messageId, workspaceId, deletedAt: null },
  });
  if (!existing) throw ApiError.notFound("Message not found");
  await prisma.chatMessage.update({
    where: { id: messageId },
    data: pinned ? { pinnedAt: new Date(), pinnedById: userId } : { pinnedAt: null, pinnedById: null },
  });
  if (pinned) {
    logActivity({
      workspaceId,
      actorId: userId,
      action: "MESSAGE_PINNED",
      targetType: "message",
      targetId: messageId,
    });
  }
  const message = await reserialize(messageId, userId);
  domainEvents.emit("chat:updated", message);
  return message;
}

export async function toggleReaction(
  userId: string,
  messageId: string,
  emoji: string,
): Promise<ChatMessageInfo> {
  const existing = await prisma.chatMessage.findFirst({ where: { id: messageId, deletedAt: null } });
  if (!existing) throw ApiError.notFound("Message not found");
  const current = await prisma.reaction.findUnique({
    where: { messageId_userId_emoji: { messageId, userId, emoji } },
  });
  if (current) {
    await prisma.reaction.delete({ where: { id: current.id } });
  } else {
    await prisma.reaction.create({ data: { messageId, userId, emoji } });
  }
  const message = await reserialize(messageId, userId);
  domainEvents.emit("chat:updated", message);
  return message;
}
