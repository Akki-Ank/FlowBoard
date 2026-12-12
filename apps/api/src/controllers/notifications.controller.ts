/**
 * HTTP controller for notification inbox.
 */
import type { Request, Response } from "express";
import { callerId } from "../middleware/auth";
import { validatedQuery } from "../middleware/validate";
import * as notificationsService from "../services/collaboration/notifications.service";
import { sendSuccess } from "../utils/response";

export async function listNotifications(req: Request, res: Response): Promise<void> {
  const query = validatedQuery<{ cursor?: string; limit: number; unread: boolean }>(req);
  const page = await notificationsService.listNotifications(callerId(req), {
    cursor: query.cursor,
    limit: query.limit,
    unreadOnly: query.unread,
  });
  sendSuccess(res, page);
}

export async function unreadCount(req: Request, res: Response): Promise<void> {
  const count = await notificationsService.unreadCount(callerId(req));
  sendSuccess(res, { count });
}

export async function markAllRead(req: Request, res: Response): Promise<void> {
  await notificationsService.markAllRead(callerId(req));
  sendSuccess(res, { ok: true }, "All notifications marked read");
}

export async function markRead(req: Request, res: Response): Promise<void> {
  await notificationsService.markRead(callerId(req), req.params.notificationId as string);
  sendSuccess(res, { ok: true }, "Notification marked read");
}

export async function removeNotification(req: Request, res: Response): Promise<void> {
  await notificationsService.remove(callerId(req), req.params.notificationId as string);
  sendSuccess(res, { ok: true }, "Notification deleted");
}
