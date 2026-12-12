/**
 * Notification inbox routes mounted at /api/v1/notifications.
 */
import { Router } from "express";
import { z } from "zod";
import { cursorPaginationSchema } from "@flowboard/shared";
import * as controller from "../controllers/notifications.controller";
import { requireAuth } from "../middleware/auth";
import { validate } from "../middleware/validate";

const listQuerySchema = cursorPaginationSchema.extend({
  unread: z.coerce.boolean().default(false),
});

export const notificationsRouter: Router = Router();
notificationsRouter.use(requireAuth);

notificationsRouter.get("/", validate(listQuerySchema, "query"), controller.listNotifications);
notificationsRouter.get("/unread-count", controller.unreadCount);
notificationsRouter.post("/read-all", controller.markAllRead);
notificationsRouter.post("/:notificationId/read", controller.markRead);
notificationsRouter.delete("/:notificationId", controller.removeNotification);
