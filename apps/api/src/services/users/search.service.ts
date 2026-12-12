/**
 * Workspace-scoped search across workspaces, boards, and members.
 */
import type { SearchResults } from "@flowboard/shared";
import { prisma } from "../../utils/prisma";

export async function searchAll(userId: string, query: string): Promise<SearchResults> {
  const memberships = await prisma.workspaceMember.findMany({
    where: { userId, workspace: { deletedAt: null } },
    select: { workspaceId: true, workspace: { select: { name: true } } },
  });
  const workspaceIds = memberships.map((member) => member.workspaceId);
  const workspaceNames = new Map(
    memberships.map((member) => [member.workspaceId, member.workspace.name]),
  );

  const [workspaces, boards, members] = await Promise.all([
    prisma.workspace.findMany({
      where: { id: { in: workspaceIds }, name: { contains: query, mode: "insensitive" } },
      select: { id: true, name: true, slug: true, icon: true, themeColor: true },
      take: 5,
    }),
    prisma.board.findMany({
      where: {
        workspaceId: { in: workspaceIds },
        deletedAt: null,
        title: { contains: query, mode: "insensitive" },
      },
      select: { id: true, workspaceId: true, title: true, icon: true },
      orderBy: { lastEditedAt: "desc" },
      take: 8,
    }),
    prisma.workspaceMember.findMany({
      where: {
        workspaceId: { in: workspaceIds },
        user: { name: { contains: query, mode: "insensitive" } },
      },
      select: {
        workspaceId: true,
        user: { select: { id: true, name: true, avatarUrl: true } },
      },
      take: 6,
    }),
  ]);

  return {
    workspaces,
    boards: boards.map((board) => ({
      ...board,
      workspaceName: workspaceNames.get(board.workspaceId) ?? "",
    })),
    members: members.map((member) => ({
      ...member.user,
      workspaceId: member.workspaceId,
      workspaceName: workspaceNames.get(member.workspaceId) ?? "",
    })),
  };
}
