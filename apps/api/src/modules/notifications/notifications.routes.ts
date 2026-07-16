/**
 * Notification inbox routes — docs/API.md §Notifications.
 */
import { Router } from "express";
import { z } from "zod";
import { cursorPaginationSchema } from "@flowboard/shared";
import { requireAuth, callerId } from "../../middleware/auth";
import { validate, validatedQuery } from "../../middleware/validate";
import * as service from "./notifications.service";

const listQuerySchema = cursorPaginationSchema.extend({
  unread: z.coerce.boolean().default(false),
});

export const notificationsRouter: Router = Router();
notificationsRouter.use(requireAuth);

notificationsRouter.get("/", validate(listQuerySchema, "query"), async (req, res) => {
  const query = validatedQuery<z.infer<typeof listQuerySchema>>(req);
  res.json(
    await service.listNotifications(callerId(req), {
      cursor: query.cursor,
      limit: query.limit,
      unreadOnly: query.unread,
    }),
  );
});

notificationsRouter.get("/unread-count", async (req, res) => {
  res.json({ count: await service.unreadCount(callerId(req)) });
});

notificationsRouter.post("/read-all", async (req, res) => {
  await service.markAllRead(callerId(req));
  res.json({ ok: true });
});

notificationsRouter.post("/:notificationId/read", async (req, res) => {
  await service.markRead(callerId(req), req.params.notificationId as string);
  res.json({ ok: true });
});

notificationsRouter.delete("/:notificationId", async (req, res) => {
  await service.remove(callerId(req), req.params.notificationId as string);
  res.json({ ok: true });
});
