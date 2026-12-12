/**
 * Comment routes mounted at /api/v1/boards/:boardId/comments.
 */
import { Router } from "express";
import { createCommentSchema, updateCommentSchema } from "@flowboard/shared";
import * as controller from "../controllers/comments.controller";
import { requireAuth } from "../middleware/auth";
import { requireBoard } from "../middleware/rbac";
import { validate } from "../middleware/validate";

export const commentsRouter: Router = Router({ mergeParams: true });
commentsRouter.use(requireAuth);

commentsRouter.get("/", requireBoard("content.view"), controller.listComments);
commentsRouter.post(
  "/",
  requireBoard("comment.create"),
  validate(createCommentSchema),
  controller.createComment,
);
commentsRouter.patch(
  "/:commentId",
  requireBoard("comment.create"),
  validate(updateCommentSchema),
  controller.updateComment,
);
commentsRouter.delete("/:commentId", requireBoard("comment.create"), controller.deleteComment);
commentsRouter.post("/:commentId/resolve", requireBoard("comment.resolve"), controller.resolveComment);
commentsRouter.post(
  "/:commentId/unresolve",
  requireBoard("comment.resolve"),
  controller.unresolveComment,
);
commentsRouter.post(
  "/:commentId/replies",
  requireBoard("comment.create"),
  validate(updateCommentSchema),
  controller.addReply,
);
