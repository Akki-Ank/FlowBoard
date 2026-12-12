/**
 * HTTP controller for board comments and comment replies.
 */
import type { Request, Response } from "express";
import { can } from "@flowboard/shared";
import { callerId } from "../middleware/auth";
import { membership } from "../middleware/rbac";
import * as commentsService from "../services/collaboration/comments.service";
import { sendSuccess } from "../utils/response";

export async function listComments(req: Request, res: Response): Promise<void> {
  const comments = await commentsService.listComments(membership(req).boardId as string);
  sendSuccess(res, { comments });
}

export async function createComment(req: Request, res: Response): Promise<void> {
  const comment = await commentsService.createComment(
    callerId(req),
    membership(req).boardId as string,
    req.body,
  );
  sendSuccess(res, { comment }, "Comment added", 201);
}

export async function updateComment(req: Request, res: Response): Promise<void> {
  const comment = await commentsService.updateComment(
    callerId(req),
    req.params.commentId as string,
    req.body.body,
  );
  sendSuccess(res, { comment }, "Comment updated");
}

export async function deleteComment(req: Request, res: Response): Promise<void> {
  const moderator = can(membership(req).role, "chat.moderate");
  await commentsService.deleteComment(callerId(req), moderator, req.params.commentId as string);
  sendSuccess(res, { ok: true }, "Comment deleted");
}

export async function resolveComment(req: Request, res: Response): Promise<void> {
  const comment = await commentsService.setResolved(
    callerId(req),
    membership(req).workspaceId,
    req.params.commentId as string,
    true,
  );
  sendSuccess(res, { comment }, "Comment resolved");
}

export async function unresolveComment(req: Request, res: Response): Promise<void> {
  const comment = await commentsService.setResolved(
    callerId(req),
    membership(req).workspaceId,
    req.params.commentId as string,
    false,
  );
  sendSuccess(res, { comment }, "Comment reopened");
}

export async function addReply(req: Request, res: Response): Promise<void> {
  const comment = await commentsService.addReply(
    callerId(req),
    req.params.commentId as string,
    req.body.body,
  );
  sendSuccess(res, { comment }, "Reply added", 201);
}
