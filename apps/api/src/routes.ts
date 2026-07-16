/**
 * Versioned API router — feature module routers mount here.
 * Paths follow docs/API.md exactly.
 */
import { Router } from "express";
import { authRouter } from "./modules/auth/auth.routes";
import { usersRouter } from "./modules/users/users.routes";
import { workspacesRouter } from "./modules/workspaces/workspaces.routes";
import { membersRouter } from "./modules/members/members.routes";
import { workspaceBoardsRouter, boardsRouter } from "./modules/boards/boards.routes";
import { commentsRouter } from "./modules/comments/comments.routes";
import { chatRouter } from "./modules/chat/chat.routes";
import { filesRouter, foldersRouter } from "./modules/files/files.routes";
import { notificationsRouter } from "./modules/notifications/notifications.routes";
import { searchRouter } from "./modules/search/search.routes";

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
