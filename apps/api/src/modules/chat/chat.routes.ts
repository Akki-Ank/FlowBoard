/**
 * Chat routes — docs/API.md §Chat. Mounted at /workspaces/:workspaceId/messages.
 */
import { Router } from "express";
import { z } from "zod";
import {
  can,
  cursorPaginationSchema,
  editMessageSchema,
  idSchema,
  reactionSchema,
  sendMessageSchema,
} from "@flowboard/shared";
import { requireAuth, callerId } from "../../middleware/auth";
import { membership, requireWorkspace } from "../../middleware/rbac";
import { validate, validatedQuery } from "../../middleware/validate";
import * as service from "./chat.service";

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
  async (req, res) => {
    const query = validatedQuery<z.infer<typeof listQuerySchema>>(req);
    res.json(
      await service.listMessages(callerId(req), membership(req).workspaceId, {
        cursor: query.cursor,
        limit: query.limit,
        parentId: query.parentId ?? null,
        pinned: query.pinned,
      }),
    );
  },
);

chatRouter.post("/", requireWorkspace("chat.send"), validate(sendMessageSchema), async (req, res) => {
  res.status(201).json({
    message: await service.sendMessage(callerId(req), membership(req).workspaceId, req.body),
  });
});

chatRouter.patch(
  "/:messageId",
  requireWorkspace("chat.send"),
  validate(editMessageSchema),
  async (req, res) => {
    res.json({
      message: await service.editMessage(callerId(req), req.params.messageId as string, req.body.body),
    });
  },
);

chatRouter.delete("/:messageId", requireWorkspace("chat.send"), async (req, res) => {
  const moderator = can(membership(req).role, "chat.moderate");
  await service.deleteMessage(callerId(req), moderator, req.params.messageId as string);
  res.json({ ok: true });
});

chatRouter.post("/:messageId/pin", requireWorkspace("chat.moderate"), async (req, res) => {
  res.json({
    message: await service.setPinned(
      callerId(req),
      membership(req).workspaceId,
      req.params.messageId as string,
      true,
    ),
  });
});

chatRouter.post("/:messageId/unpin", requireWorkspace("chat.moderate"), async (req, res) => {
  res.json({
    message: await service.setPinned(
      callerId(req),
      membership(req).workspaceId,
      req.params.messageId as string,
      false,
    ),
  });
});

chatRouter.post(
  "/:messageId/reactions",
  requireWorkspace("chat.send"),
  validate(reactionSchema),
  async (req, res) => {
    res.json({
      message: await service.toggleReaction(callerId(req), req.params.messageId as string, req.body.emoji),
    });
  },
);
