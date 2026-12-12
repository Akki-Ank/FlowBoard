/**
 * Chat routes mounted at /api/v1/workspaces/:workspaceId/messages.
 */
import { Router } from "express";
import { z } from "zod";
import {
  cursorPaginationSchema,
  editMessageSchema,
  idSchema,
  reactionSchema,
  sendMessageSchema,
} from "@flowboard/shared";
import * as controller from "../controllers/chat.controller";
import { requireAuth } from "../middleware/auth";
import { requireWorkspace } from "../middleware/rbac";
import { validate } from "../middleware/validate";

const listQuerySchema = cursorPaginationSchema.extend({
  parentId: idSchema.optional(),
  pinned: z.coerce.boolean().default(false),
});

export const chatRouter: Router = Router({ mergeParams: true });
chatRouter.use(requireAuth);

chatRouter.get(
  "/",
  requireWorkspace("content.view"),
  validate(listQuerySchema, "query"),
  controller.listMessages,
);
chatRouter.post("/", requireWorkspace("chat.send"), validate(sendMessageSchema), controller.sendMessage);
chatRouter.patch(
  "/:messageId",
  requireWorkspace("chat.send"),
  validate(editMessageSchema),
  controller.editMessage,
);
chatRouter.delete("/:messageId", requireWorkspace("chat.send"), controller.deleteMessage);
chatRouter.post("/:messageId/pin", requireWorkspace("chat.moderate"), controller.pinMessage);
chatRouter.post("/:messageId/unpin", requireWorkspace("chat.moderate"), controller.unpinMessage);
chatRouter.post(
  "/:messageId/reactions",
  requireWorkspace("chat.send"),
  validate(reactionSchema),
  controller.toggleReaction,
);
