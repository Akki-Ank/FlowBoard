/**
 * Board comments: anchored threads with replies and resolution state.
 */
import type { CommentInfo } from "@flowboard/shared";
import { ApiError } from "../../utils/errors";
import { domainEvents } from "../../utils/events";
import { prisma } from "../../utils/prisma";
import { toPublicUser } from "../../utils/serializers";
import { logActivity } from "./activity.service";
import { notify } from "./notifications.service";

const commentInclude = {
  author: { select: { id: true, name: true, avatarUrl: true } },
  replies: {
    include: { author: { select: { id: true, name: true, avatarUrl: true } } },
    orderBy: { createdAt: "asc" as const },
  },
};

type CommentRow = NonNullable<
  Awaited<ReturnType<typeof prisma.comment.findFirst<{ include: typeof commentInclude }>>>
>;

function serialize(row: CommentRow): CommentInfo {
  return {
    id: row.id,
    boardId: row.boardId,
    author: toPublicUser(row.author),
    objectId: row.objectId,
    x: row.x,
    y: row.y,
    body: row.body,
    resolved: row.resolvedAt !== null,
    replies: row.replies.map((reply) => ({
      id: reply.id,
      author: toPublicUser(reply.author),
      body: reply.body,
      createdAt: reply.createdAt.toISOString(),
    })),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

async function reserialize(commentId: string): Promise<CommentInfo> {
  const row = await prisma.comment.findUniqueOrThrow({
    where: { id: commentId },
    include: commentInclude,
  });
  return serialize(row);
}

export async function listComments(boardId: string): Promise<CommentInfo[]> {
  const rows = await prisma.comment.findMany({
    where: { boardId },
    include: commentInclude,
    orderBy: { createdAt: "asc" },
  });
  return rows.map(serialize);
}

export async function createComment(
  userId: string,
  boardId: string,
  input: { body: string; objectId?: string | null; x?: number | null; y?: number | null },
): Promise<CommentInfo> {
  const row = await prisma.comment.create({
    data: {
      boardId,
      authorId: userId,
      body: input.body,
      objectId: input.objectId ?? null,
      x: input.x ?? null,
      y: input.y ?? null,
    },
    include: commentInclude,
  });
  const comment = serialize(row);
  domainEvents.emit("comment:new", comment);
  return comment;
}

export async function updateComment(
  userId: string,
  commentId: string,
  body: string,
): Promise<CommentInfo> {
  const existing = await prisma.comment.findUnique({ where: { id: commentId } });
  if (!existing) throw ApiError.notFound("Comment not found");
  if (existing.authorId !== userId) throw ApiError.forbidden("Only the author can edit a comment");
  await prisma.comment.update({ where: { id: commentId }, data: { body } });
  const comment = await reserialize(commentId);
  domainEvents.emit("comment:updated", comment);
  return comment;
}

export async function deleteComment(
  userId: string,
  isModerator: boolean,
  commentId: string,
): Promise<void> {
  const existing = await prisma.comment.findUnique({ where: { id: commentId } });
  if (!existing) throw ApiError.notFound("Comment not found");
  if (existing.authorId !== userId && !isModerator) throw ApiError.forbidden();
  await prisma.comment.delete({ where: { id: commentId } });
  domainEvents.emit("comment:deleted", { boardId: existing.boardId, commentId });
}

export async function setResolved(
  userId: string,
  workspaceId: string,
  commentId: string,
  resolved: boolean,
): Promise<CommentInfo> {
  const existing = await prisma.comment.findUnique({ where: { id: commentId } });
  if (!existing) throw ApiError.notFound("Comment not found");
  await prisma.comment.update({
    where: { id: commentId },
    data: resolved
      ? { resolvedAt: new Date(), resolvedById: userId }
      : { resolvedAt: null, resolvedById: null },
  });
  if (resolved) {
    logActivity({
      workspaceId,
      actorId: userId,
      action: "COMMENT_RESOLVED",
      targetType: "comment",
      targetId: commentId,
    });
  }
  const comment = await reserialize(commentId);
  domainEvents.emit("comment:updated", comment);
  return comment;
}

export async function addReply(
  userId: string,
  commentId: string,
  body: string,
): Promise<CommentInfo> {
  const parent = await prisma.comment.findUnique({
    where: { id: commentId },
    include: { board: { select: { title: true, workspaceId: true } } },
  });
  if (!parent) throw ApiError.notFound("Comment not found");
  await prisma.commentReply.create({ data: { commentId, authorId: userId, body } });
  await notify({
    userId: parent.authorId,
    type: "COMMENT_REPLY",
    title: "New reply",
    body: `Someone replied to your comment on ${parent.board.title}`,
    link: `/b/${parent.boardId}`,
    actorId: userId,
  });
  const comment = await reserialize(commentId);
  domainEvents.emit("comment:updated", comment);
  return comment;
}
