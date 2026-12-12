/**
 * Versioned API router mounted at /api/v1.
 */
import { Router } from "express";
import { authRouter } from "./auth.routes";
import { boardsRouter, workspaceBoardsRouter } from "./boards.routes";
import { chatRouter } from "./chat.routes";
import { commentsRouter } from "./comments.routes";
import { filesRouter, foldersRouter } from "./files.routes";
import { membersRouter } from "./members.routes";
import { notificationsRouter } from "./notifications.routes";
import { searchRouter } from "./search.routes";
import { usersRouter } from "./users.routes";
import { workspacesRouter } from "./workspaces.routes";

export const apiRouter: Router = Router();

apiRouter.use("/auth", authRouter);
apiRouter.use("/users", usersRouter);
apiRouter.use("/workspaces", workspacesRouter);
apiRouter.use("/workspaces/:workspaceId/members", membersRouter);
apiRouter.use("/workspaces/:workspaceId/boards", workspaceBoardsRouter);
apiRouter.use("/workspaces/:workspaceId/messages", chatRouter);
apiRouter.use("/workspaces/:workspaceId/files", filesRouter);
apiRouter.use("/workspaces/:workspaceId/folders", foldersRouter);
apiRouter.use("/boards", boardsRouter);
apiRouter.use("/boards/:boardId/comments", commentsRouter);
apiRouter.use("/notifications", notificationsRouter);
apiRouter.use("/search", searchRouter);
