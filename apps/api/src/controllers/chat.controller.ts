/**
 * HTTP controller for workspace chat messages, pins, and reactions.
 */
import type { Request, Response } from "express";
import { can } from "@flowboard/shared";
import { callerId } from "../middleware/auth";
import { membership } from "../middleware/rbac";
import { validatedQuery } from "../middleware/validate";
import * as chatService from "../services/collaboration/chat.service";
import { sendSuccess } from "../utils/response";

export async function listMessages(req: Request, res: Response): Promise<void> {
  const query = validatedQuery<{
    cursor?: string;
    limit: number;
    parentId?: string;
    pinned: boolean;
  }>(req);
  const page = await chatService.listMessages(callerId(req), membership(req).workspaceId, {
    cursor: query.cursor,
    limit: query.limit,
    parentId: query.parentId ?? null,
    pinned: query.pinned,
  });
  sendSuccess(res, page);
}

export async function sendMessage(req: Request, res: Response): Promise<void> {
  const message = await chatService.sendMessage(
    callerId(req),
    membership(req).workspaceId,
    req.body,
  );
  sendSuccess(res, { message }, "Message sent", 201);
}

export async function editMessage(req: Request, res: Response): Promise<void> {
  const message = await chatService.editMessage(
    callerId(req),
    req.params.messageId as string,
    req.body.body,
  );
  sendSuccess(res, { message }, "Message updated");
}

export async function deleteMessage(req: Request, res: Response): Promise<void> {
  const moderator = can(membership(req).role, "chat.moderate");
  await chatService.deleteMessage(callerId(req), moderator, req.params.messageId as string);
  sendSuccess(res, { ok: true }, "Message deleted");
}

export async function pinMessage(req: Request, res: Response): Promise<void> {
  const message = await chatService.setPinned(
    callerId(req),
    membership(req).workspaceId,
    req.params.messageId as string,
    true,
  );
  sendSuccess(res, { message }, "Message pinned");
}

export async function unpinMessage(req: Request, res: Response): Promise<void> {
  const message = await chatService.setPinned(
    callerId(req),
    membership(req).workspaceId,
    req.params.messageId as string,
    false,
  );
  sendSuccess(res, { message }, "Message unpinned");
}

export async function toggleReaction(req: Request, res: Response): Promise<void> {
  const message = await chatService.toggleReaction(
    callerId(req),
    req.params.messageId as string,
    req.body.emoji,
  );
  sendSuccess(res, { message });
}
