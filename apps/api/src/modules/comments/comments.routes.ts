/**
 * Comment routes — docs/API.md §Comments. Mounted at /boards/:boardId/comments.
 */
import { Router } from "express";
import { can, createCommentSchema, updateCommentSchema } from "@flowboard/shared";
import { requireAuth, callerId } from "../../middleware/auth";
import { membership, requireBoard } from "../../middleware/rbac";
import { validate } from "../../middleware/validate";
import * as service from "./comments.service";

export const commentsRouter: Router = Router({ mergeParams: true });
commentsRouter.use(requireAuth);

commentsRouter.get("/", requireBoard("content.view"), async (req, res) => {
  res.json({ comments: await service.listComments(membership(req).boardId as string) });
});

commentsRouter.post(
  "/",
  requireBoard("comment.create"),
  validate(createCommentSchema),
  async (req, res) => {
    res.status(201).json({
      comment: await service.createComment(callerId(req), membership(req).boardId as string, req.body),
    });
  },
);

commentsRouter.patch(
  "/:commentId",
  requireBoard("comment.create"),
  validate(updateCommentSchema),
  async (req, res) => {
    res.json({
      comment: await service.updateComment(callerId(req), req.params.commentId as string, req.body.body),
    });
  },
);

commentsRouter.delete("/:commentId", requireBoard("comment.create"), async (req, res) => {
  const moderator = can(membership(req).role, "chat.moderate");
  await service.deleteComment(callerId(req), moderator, req.params.commentId as string);
  res.json({ ok: true });
});

commentsRouter.post("/:commentId/resolve", requireBoard("comment.resolve"), async (req, res) => {
  res.json({
    comment: await service.setResolved(
      callerId(req),
      membership(req).workspaceId,
      req.params.commentId as string,
      true,
    ),
  });
});

commentsRouter.post("/:commentId/unresolve", requireBoard("comment.resolve"), async (req, res) => {
  res.json({
    comment: await service.setResolved(
      callerId(req),
      membership(req).workspaceId,
      req.params.commentId as string,
      false,
    ),
  });
});

commentsRouter.post(
  "/:commentId/replies",
  requireBoard("comment.create"),
  validate(updateCommentSchema),
  async (req, res) => {
    res.status(201).json({
      comment: await service.addReply(callerId(req), req.params.commentId as string, req.body.body),
    });
  },
);
