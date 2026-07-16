/**
 * Workspace lifecycle: CRUD with 30-day trash, pin/favorite/archive flags,
 * join-code and invite-link membership, and the activity feed.
 */
import type {
  InvitePreview,
  Role,
  WorkspaceDetail,
  WorkspaceSummary,
  WorkspaceVisibility,
} from "@flowboard/shared";
import { can, roleAtLeast } from "@flowboard/shared";
import { prisma } from "../../lib/prisma";
import { ApiError } from "../../lib/errors";
import { generateJoinCode, generateOpaqueToken, generateSlug } from "../../lib/tokens";
import { toPublicUser } from "../../lib/serializers";
import { logActivity } from "../activity/activity.service";
import { notify } from "../notifications/notifications.service";

export type WorkspaceFilter = "active" | "archived" | "trash";

const memberPreviewInclude = {
  members: {
    take: 4,
    orderBy: { joinedAt: "asc" as const },
    include: { user: { select: { id: true, name: true, avatarUrl: true } } },
  },
  _count: { select: { members: true, boards: true } },
};

type WorkspaceWithMeta = NonNullable<
  Awaited<
    ReturnType<
      typeof prisma.workspace.findFirst<{
        include: typeof memberPreviewInclude;
      }>
    >
  >
>;

function toSummary(
  workspace: WorkspaceWithMeta,
  membership: { role: Role; pinnedAt: Date | null; favoritedAt: Date | null; archivedAt: Date | null },
  lastActivityAt: Date,
): WorkspaceSummary {
  return {
    id: workspace.id,
    name: workspace.name,
    slug: workspace.slug,
    description: workspace.description,
    icon: workspace.icon,
    themeColor: workspace.themeColor,
    coverImageUrl: workspace.coverImageUrl,
    visibility: workspace.visibility,
    myRole: membership.role,
    pinned: membership.pinnedAt !== null,
    favorited: membership.favoritedAt !== null,
    archived: membership.archivedAt !== null,
    memberCount: workspace._count.members,
    boardCount: workspace._count.boards,
    memberPreview: workspace.members.map((member) => toPublicUser(member.user)),
    lastActivityAt: lastActivityAt.toISOString(),
    deletedAt: workspace.deletedAt?.toISOString() ?? null,
    createdAt: workspace.createdAt.toISOString(),
  };
}

function toDetail(
  workspace: WorkspaceWithMeta,
  membership: { role: Role; pinnedAt: Date | null; favoritedAt: Date | null; archivedAt: Date | null },
  lastActivityAt: Date,
): WorkspaceDetail {
  const admin = can(membership.role, "workspace.editSettings");
  return {
    ...toSummary(workspace, membership, lastActivityAt),
    ownerId: workspace.ownerId,
    joinCode: admin ? workspace.joinCode : null,
    inviteToken: admin ? workspace.inviteToken : null,
  };
}

// ---------------------------------------------------------------------------
// Reads
// ---------------------------------------------------------------------------

export async function listMine(userId: string, filter: WorkspaceFilter): Promise<WorkspaceSummary[]> {
  const memberships = await prisma.workspaceMember.findMany({
    where: {
      userId,
      ...(filter === "trash"
        ? { workspace: { deletedAt: { not: null }, ownerId: userId } }
        : {
            workspace: { deletedAt: null },
            archivedAt: filter === "archived" ? { not: null } : null,
          }),
    },
    include: { workspace: { include: memberPreviewInclude } },
    orderBy: { lastVisitedAt: { sort: "desc", nulls: "last" } },
  });

  const lastEdits = await prisma.board.groupBy({
    by: ["workspaceId"],
    where: { workspaceId: { in: memberships.map((m) => m.workspaceId) }, deletedAt: null },
    _max: { lastEditedAt: true },
  });
  const lastEditByWorkspace = new Map(
    lastEdits.map((entry) => [entry.workspaceId, entry._max.lastEditedAt ?? new Date(0)]),
  );

  return memberships.map((member) =>
    toSummary(
      member.workspace,
      member,
      new Date(
        Math.max(
          member.workspace.updatedAt.getTime(),
          lastEditByWorkspace.get(member.workspaceId)?.getTime() ?? 0,
        ),
      ),
    ),
  );
}

export async function getWorkspace(userId: string, workspaceId: string): Promise<WorkspaceDetail> {
  const workspace = await prisma.workspace.findFirst({
    where: { id: workspaceId, deletedAt: null },
    include: memberPreviewInclude,
  });
  if (!workspace) throw ApiError.notFound("Workspace not found");

  const member = await prisma.workspaceMember.findUnique({
    where: { workspaceId_userId: { workspaceId, userId } },
  });
  if (!member) {
    if (workspace.visibility !== "PUBLIC") throw ApiError.notFound("Workspace not found");
    // Public workspaces are viewable by any signed-in user as a guest.
    return toDetail(
      workspace,
      { role: "GUEST", pinnedAt: null, favoritedAt: null, archivedAt: null },
      workspace.updatedAt,
    );
  }

  void prisma.workspaceMember
    .update({ where: { id: member.id }, data: { lastVisitedAt: new Date() } })
    .catch(() => undefined);

  return toDetail(workspace, member, workspace.updatedAt);
}

// ---------------------------------------------------------------------------
// Create / update / delete
// ---------------------------------------------------------------------------

export async function createWorkspace(
  userId: string,
  input: {
    name: string;
    description?: string;
    icon: string;
    themeColor: string;
    visibility: WorkspaceVisibility;
  },
): Promise<WorkspaceDetail> {
  const workspace = await prisma.workspace.create({
    data: {
      name: input.name,
      slug: generateSlug(input.name),
      description: input.description ?? null,
      icon: input.icon,
      themeColor: input.themeColor,
      visibility: input.visibility,
      joinCode: generateJoinCode(),
      inviteToken: generateOpaqueToken().slice(0, 32),
      ownerId: userId,
      members: { create: { userId, role: "OWNER" } },
    },
    include: memberPreviewInclude,
  });
  logActivity({ workspaceId: workspace.id, actorId: userId, action: "WORKSPACE_CREATED" });
  return toDetail(
    workspace,
    { role: "OWNER", pinnedAt: null, favoritedAt: null, archivedAt: null },
    workspace.updatedAt,
  );
}

export async function updateWorkspace(
  userId: string,
  workspaceId: string,
  input: Partial<{
    name: string;
    description: string | null;
    icon: string;
    themeColor: string;
    coverImageUrl: string | null;
    visibility: WorkspaceVisibility;
  }>,
): Promise<WorkspaceDetail> {
  await prisma.workspace.update({ where: { id: workspaceId }, data: input });
  logActivity({ workspaceId, actorId: userId, action: "WORKSPACE_UPDATED", meta: { fields: Object.keys(input) } });
  return getWorkspace(userId, workspaceId);
}

export async function softDelete(userId: string, workspaceId: string): Promise<void> {
  await prisma.workspace.update({ where: { id: workspaceId }, data: { deletedAt: new Date() } });
  logActivity({ workspaceId, actorId: userId, action: "WORKSPACE_UPDATED", meta: { trashed: true } });
}

export async function restore(userId: string, workspaceId: string): Promise<void> {
  const workspace = await prisma.workspace.findUnique({ where: { id: workspaceId } });
  if (!workspace || workspace.ownerId !== userId || !workspace.deletedAt) {
    throw ApiError.notFound("Workspace not found in trash");
  }
  await prisma.workspace.update({ where: { id: workspaceId }, data: { deletedAt: null } });
}

export async function permanentDelete(userId: string, workspaceId: string): Promise<void> {
  const workspace = await prisma.workspace.findUnique({ where: { id: workspaceId } });
  if (!workspace || workspace.ownerId !== userId) throw ApiError.notFound("Workspace not found");
  await prisma.workspace.delete({ where: { id: workspaceId } });
}

// ---------------------------------------------------------------------------
// Member-scoped toggles
// ---------------------------------------------------------------------------

type ToggleField = "pinnedAt" | "favoritedAt" | "archivedAt";

async function toggleFlag(userId: string, workspaceId: string, field: ToggleField): Promise<boolean> {
  const member = await prisma.workspaceMember.findUnique({
    where: { workspaceId_userId: { workspaceId, userId } },
  });
  if (!member) throw ApiError.notFound("Workspace not found");
  const nextValue = member[field] ? null : new Date();
  await prisma.workspaceMember.update({
    where: { id: member.id },
    data: { [field]: nextValue },
  });
  return nextValue !== null;
}

export const togglePin = (userId: string, workspaceId: string): Promise<boolean> =>
  toggleFlag(userId, workspaceId, "pinnedAt");
export const toggleFavorite = (userId: string, workspaceId: string): Promise<boolean> =>
  toggleFlag(userId, workspaceId, "favoritedAt");
export const toggleArchive = (userId: string, workspaceId: string): Promise<boolean> =>
  toggleFlag(userId, workspaceId, "archivedAt");

// ---------------------------------------------------------------------------
// Joining
// ---------------------------------------------------------------------------

async function addMember(userId: string, workspaceId: string): Promise<void> {
  const workspace = await prisma.workspace.findFirst({
    where: { id: workspaceId, deletedAt: null },
    select: { id: true, name: true, ownerId: true },
  });
  if (!workspace) throw ApiError.notFound("Workspace not found");

  const existing = await prisma.workspaceMember.findUnique({
    where: { workspaceId_userId: { workspaceId, userId } },
  });
  if (existing) throw ApiError.conflict("You're already a member of this workspace");

  await prisma.workspaceMember.create({ data: { workspaceId, userId, role: "EDITOR" } });
  logActivity({ workspaceId, actorId: userId, action: "MEMBER_JOINED" });
  const joiner = await prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { name: true } });
  await notify({
    userId: workspace.ownerId,
    type: "WORKSPACE_JOIN",
    title: "New member",
    body: `${joiner.name} joined ${workspace.name}`,
    link: `/w/${workspaceId}/members`,
    actorId: userId,
  });
}

export async function joinByCode(userId: string, code: string): Promise<WorkspaceDetail> {
  const workspace = await prisma.workspace.findFirst({ where: { joinCode: code, deletedAt: null } });
  if (!workspace) throw ApiError.notFound("That join code doesn't match any workspace");
  await addMember(userId, workspace.id);
  return getWorkspace(userId, workspace.id);
}

export async function invitePreview(token: string, userId: string | null): Promise<InvitePreview> {
  const workspace = await prisma.workspace.findFirst({
    where: { inviteToken: token, deletedAt: null },
    include: { _count: { select: { members: true } } },
  });
  if (!workspace) throw ApiError.notFound("This invite link is invalid or has been rotated");
  const alreadyMember = userId
    ? (await prisma.workspaceMember.findUnique({
        where: { workspaceId_userId: { workspaceId: workspace.id, userId } },
      })) !== null
    : false;
  return {
    workspaceId: workspace.id,
    name: workspace.name,
    icon: workspace.icon,
    themeColor: workspace.themeColor,
    memberCount: workspace._count.members,
    alreadyMember,
  };
}

export async function acceptInvite(userId: string, token: string): Promise<WorkspaceDetail> {
  const workspace = await prisma.workspace.findFirst({ where: { inviteToken: token, deletedAt: null } });
  if (!workspace) throw ApiError.notFound("This invite link is invalid or has been rotated");
  await addMember(userId, workspace.id);
  return getWorkspace(userId, workspace.id);
}

export async function rotateJoinCode(userId: string, workspaceId: string): Promise<{ joinCode: string; inviteToken: string }> {
  const updated = await prisma.workspace.update({
    where: { id: workspaceId },
    data: { joinCode: generateJoinCode(), inviteToken: generateOpaqueToken().slice(0, 32) },
  });
  logActivity({ workspaceId, actorId: userId, action: "WORKSPACE_UPDATED", meta: { rotatedJoinCode: true } });
  return { joinCode: updated.joinCode, inviteToken: updated.inviteToken };
}

// ---------------------------------------------------------------------------
// Guards used by controllers
// ---------------------------------------------------------------------------

export async function assertRole(userId: string, workspaceId: string, minimum: Role): Promise<Role> {
  const member = await prisma.workspaceMember.findUnique({
    where: { workspaceId_userId: { workspaceId, userId } },
    include: { workspace: { select: { deletedAt: true } } },
  });
  if (!member) throw ApiError.notFound("Workspace not found");
  if (!roleAtLeast(member.role, minimum)) throw ApiError.forbidden();
  return member.role;
}
