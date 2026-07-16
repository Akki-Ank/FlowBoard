/**
 * Workspace membership management: listing, role changes, removal/leaving,
 * and ownership transfer. Role rules come from the shared permission matrix.
 */
import type { Role, WorkspaceMemberInfo } from "@flowboard/shared";
import { canManageRole } from "@flowboard/shared";
import { prisma } from "../../lib/prisma";
import { ApiError } from "../../lib/errors";
import { toPublicUser } from "../../lib/serializers";
import { logActivity } from "../activity/activity.service";
import { notify } from "../notifications/notifications.service";
import { isUserOnline } from "../../sockets/presence";

export async function listMembers(workspaceId: string): Promise<WorkspaceMemberInfo[]> {
  const members = await prisma.workspaceMember.findMany({
    where: { workspaceId },
    include: { user: { select: { id: true, name: true, avatarUrl: true } } },
    orderBy: { joinedAt: "asc" },
  });
  const online = await Promise.all(members.map((member) => isUserOnline(member.userId)));
  return members.map((member, index) => ({
    user: toPublicUser(member.user),
    role: member.role,
    joinedAt: member.joinedAt.toISOString(),
    online: online[index] ?? false,
  }));
}

export async function changeRole(
  actorId: string,
  actorRole: Role,
  workspaceId: string,
  targetUserId: string,
  newRole: Role,
): Promise<void> {
  if (targetUserId === actorId) throw ApiError.badRequest("You can't change your own role");
  const target = await prisma.workspaceMember.findUnique({
    where: { workspaceId_userId: { workspaceId, userId: targetUserId } },
    include: { workspace: { select: { name: true } } },
  });
  if (!target) throw ApiError.notFound("Member not found");
  if (!canManageRole(actorRole, target.role) || !canManageRole(actorRole, newRole)) {
    throw ApiError.forbidden("You can't manage that member's role");
  }

  await prisma.workspaceMember.update({
    where: { id: target.id },
    data: { role: newRole },
  });
  logActivity({
    workspaceId,
    actorId,
    action: "ROLE_CHANGED",
    targetType: "user",
    targetId: targetUserId,
    meta: { from: target.role, to: newRole },
  });
  await notify({
    userId: targetUserId,
    type: "ROLE_CHANGE",
    title: "Role updated",
    body: `Your role in ${target.workspace.name} is now ${newRole.toLowerCase()}`,
    link: `/w/${workspaceId}`,
    actorId,
  });
}

export async function removeMember(
  actorId: string,
  actorRole: Role,
  workspaceId: string,
  targetUserId: string,
): Promise<void> {
  const target = await prisma.workspaceMember.findUnique({
    where: { workspaceId_userId: { workspaceId, userId: targetUserId } },
  });
  if (!target) throw ApiError.notFound("Member not found");

  const isSelf = targetUserId === actorId;
  if (isSelf) {
    if (target.role === "OWNER") {
      throw ApiError.badRequest("Transfer ownership before leaving your workspace");
    }
  } else if (!canManageRole(actorRole, target.role)) {
    throw ApiError.forbidden("You can't remove that member");
  }

  await prisma.workspaceMember.delete({ where: { id: target.id } });
  logActivity({
    workspaceId,
    actorId,
    action: isSelf ? "MEMBER_LEFT" : "MEMBER_REMOVED",
    targetType: "user",
    targetId: targetUserId,
  });
}

export async function transferOwnership(
  currentOwnerId: string,
  workspaceId: string,
  newOwnerId: string,
): Promise<void> {
  if (newOwnerId === currentOwnerId) throw ApiError.badRequest("You already own this workspace");
  const newOwnerMembership = await prisma.workspaceMember.findUnique({
    where: { workspaceId_userId: { workspaceId, userId: newOwnerId } },
    include: { workspace: { select: { name: true } } },
  });
  if (!newOwnerMembership) throw ApiError.notFound("That user isn't a member of this workspace");

  await prisma.$transaction([
    prisma.workspace.update({ where: { id: workspaceId }, data: { ownerId: newOwnerId } }),
    prisma.workspaceMember.update({
      where: { id: newOwnerMembership.id },
      data: { role: "OWNER" },
    }),
    prisma.workspaceMember.update({
      where: { workspaceId_userId: { workspaceId, userId: currentOwnerId } },
      data: { role: "ADMIN" },
    }),
  ]);
  logActivity({
    workspaceId,
    actorId: currentOwnerId,
    action: "OWNERSHIP_TRANSFERRED",
    targetType: "user",
    targetId: newOwnerId,
  });
  await notify({
    userId: newOwnerId,
    type: "ROLE_CHANGE",
    title: "You're now an owner",
    body: `You now own ${newOwnerMembership.workspace.name}`,
    link: `/w/${workspaceId}`,
    actorId: currentOwnerId,
  });
}
