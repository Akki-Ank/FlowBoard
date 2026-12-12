/**
 * Shared Socket.IO room authorization helpers and gateway types.
 */
import type { Server, Socket } from "socket.io";
import type { ClientToServerEvents, ServerToClientEvents, SocketData } from "@flowboard/shared";
import { prisma } from "../utils/prisma";

export type Gateway = Server<
  ClientToServerEvents,
  ServerToClientEvents,
  Record<string, never>,
  SocketData
>;

export type AppSocket = Socket<
  ClientToServerEvents,
  ServerToClientEvents,
  Record<string, never>,
  SocketData
>;

export async function membershipRole(userId: string, workspaceId: string) {
  const member = await prisma.workspaceMember.findUnique({
    where: { workspaceId_userId: { workspaceId, userId } },
    select: { role: true, workspace: { select: { deletedAt: true } } },
  });
  if (!member || member.workspace.deletedAt) return null;
  return member.role;
}

export async function boardContext(userId: string, boardId: string) {
  const board = await prisma.board.findFirst({
    where: { id: boardId, deletedAt: null },
    select: { workspaceId: true },
  });
  if (!board) return null;
  const role = await membershipRole(userId, board.workspaceId);
  if (!role) return null;
  return { workspaceId: board.workspaceId, role };
}
