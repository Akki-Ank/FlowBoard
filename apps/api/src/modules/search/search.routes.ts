/**
 * Global search — docs/API.md §Search. Everything is scoped to workspaces
 * the caller belongs to; there is no cross-tenant leakage by construction.
 */
import { Router } from "express";
import type { z } from "zod";
import { searchSchema, type SearchResults } from "@flowboard/shared";
import { prisma } from "../../lib/prisma";
import { requireAuth, callerId } from "../../middleware/auth";
import { validate, validatedQuery } from "../../middleware/validate";

export const searchRouter: Router = Router();
searchRouter.use(requireAuth);

searchRouter.get("/", validate(searchSchema, "query"), async (req, res) => {
  const { q } = validatedQuery<z.infer<typeof searchSchema>>(req);
  const userId = callerId(req);

  const memberships = await prisma.workspaceMember.findMany({
    where: { userId, workspace: { deletedAt: null } },
    select: { workspaceId: true, workspace: { select: { name: true } } },
  });
  const workspaceIds = memberships.map((member) => member.workspaceId);
  const workspaceNames = new Map(memberships.map((member) => [member.workspaceId, member.workspace.name]));

  const [workspaces, boards, members] = await Promise.all([
    prisma.workspace.findMany({
      where: { id: { in: workspaceIds }, name: { contains: q, mode: "insensitive" } },
      select: { id: true, name: true, slug: true, icon: true, themeColor: true },
      take: 5,
    }),
    prisma.board.findMany({
      where: {
        workspaceId: { in: workspaceIds },
        deletedAt: null,
        title: { contains: q, mode: "insensitive" },
      },
      select: { id: true, workspaceId: true, title: true, icon: true },
      orderBy: { lastEditedAt: "desc" },
      take: 8,
    }),
    prisma.workspaceMember.findMany({
      where: {
        workspaceId: { in: workspaceIds },
        user: { name: { contains: q, mode: "insensitive" } },
      },
      select: {
        workspaceId: true,
        user: { select: { id: true, name: true, avatarUrl: true } },
      },
      take: 6,
    }),
  ]);

  const results: SearchResults = {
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
  res.json(results);
});
