/**
 * Workspace RBAC middleware. Resolves the caller's membership (directly from
 * `:workspaceId`, or via `:boardId` → workspace) and enforces a permission
 * from the shared matrix. Attaches the membership for services to reuse.
 */
import type { NextFunction, Request, RequestHandler, Response } from "express";
import { can, type Permission, type Role } from "@flowboard/shared";
import { prisma } from "../lib/prisma";
import { ApiError } from "../lib/errors";
import { callerId } from "./auth";

export interface MembershipContext {
  workspaceId: string;
  boardId?: string;
  role: Role;
}

/** The resolved membership — only call behind an RBAC middleware. */
export function membership(req: Request): MembershipContext {
  if (!req.membership) throw ApiError.internal("RBAC middleware missing on this route");
  return req.membership;
}

async function resolveMembership(userId: string, workspaceId: string): Promise<Role | null> {
  const member = await prisma.workspaceMember.findUnique({
    where: { workspaceId_userId: { workspaceId, userId } },
    select: { role: true, workspace: { select: { deletedAt: true } } },
  });
  if (!member || member.workspace.deletedAt) return null;
  return member.role;
}

/** Requires `:workspaceId` in the route path. */
export function requireWorkspace(permission: Permission): RequestHandler {
  return async (req: Request, _res: Response, next: NextFunction) => {
    try {
      const raw = req.params.workspaceId;
      const workspaceId = typeof raw === "string" ? raw : undefined;
      if (!workspaceId) throw ApiError.badRequest("Missing workspace id");
      const role = await resolveMembership(callerId(req), workspaceId);
      if (!role) throw ApiError.notFound("Workspace not found");
      if (!can(role, permission)) throw ApiError.forbidden();
      req.membership = { workspaceId, role };
      next();
    } catch (error) {
      next(error);
    }
  };
}

/** Requires `:boardId` in the route path; resolves through the board's workspace. */
export function requireBoard(permission: Permission): RequestHandler {
  return async (req: Request, _res: Response, next: NextFunction) => {
    try {
      const rawBoardId = req.params.boardId;
      const boardId = typeof rawBoardId === "string" ? rawBoardId : undefined;
      if (!boardId) throw ApiError.badRequest("Missing board id");
      const board = await prisma.board.findUnique({
        where: { id: boardId },
        select: { workspaceId: true },
      });
      if (!board) throw ApiError.notFound("Board not found");
      const role = await resolveMembership(callerId(req), board.workspaceId);
      if (!role) throw ApiError.notFound("Board not found");
      if (!can(role, permission)) throw ApiError.forbidden();
      req.membership = { workspaceId: board.workspaceId, boardId, role };
      next();
    } catch (error) {
      next(error);
    }
  };
}
