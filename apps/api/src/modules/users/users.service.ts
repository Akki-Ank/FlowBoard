/**
 * Current-user profile: reads, updates, password changes, connected
 * accounts, GDPR-style export, and account deletion.
 */
import bcrypt from "bcryptjs";
import type { ConnectedAccount, CurrentUser, UserStats } from "@flowboard/shared";
import { prisma } from "../../lib/prisma";
import { ApiError } from "../../lib/errors";
import { mergePreferences, toCurrentUser } from "../../lib/serializers";

const BCRYPT_ROUNDS = 12;

export async function getMe(userId: string): Promise<{ user: CurrentUser; stats: UserStats }> {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  const [workspaces, boards, edits, comments, replies] = await Promise.all([
    prisma.workspaceMember.count({ where: { userId, workspace: { deletedAt: null } } }),
    prisma.board.count({ where: { createdById: userId, deletedAt: null } }),
    prisma.boardObject.count({ where: { createdById: userId } }),
    prisma.comment.count({ where: { authorId: userId } }),
    prisma.commentReply.count({ where: { authorId: userId } }),
  ]);
  return {
    user: toCurrentUser(user),
    stats: { workspaces, boards, edits, comments: comments + replies },
  };
}

export async function updateMe(
  userId: string,
  input: {
    name?: string;
    bio?: string | null;
    avatarUrl?: string | null;
    bannerUrl?: string | null;
    preferences?: Record<string, unknown>;
  },
): Promise<CurrentUser> {
  const current = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  const preferences = input.preferences
    ? { ...mergePreferences(current.preferences), ...input.preferences }
    : undefined;
  const user = await prisma.user.update({
    where: { id: userId },
    data: {
      name: input.name,
      bio: input.bio,
      avatarUrl: input.avatarUrl,
      bannerUrl: input.bannerUrl,
      ...(preferences ? { preferences } : {}),
    },
  });
  return toCurrentUser(user);
}

export async function changePassword(
  userId: string,
  input: { currentPassword?: string; newPassword: string },
): Promise<void> {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  if (user.passwordHash) {
    if (!input.currentPassword) throw ApiError.badRequest("Current password is required");
    const ok = await bcrypt.compare(input.currentPassword, user.passwordHash);
    if (!ok) throw ApiError.badRequest("Current password is incorrect");
  }
  await prisma.user.update({
    where: { id: userId },
    data: { passwordHash: await bcrypt.hash(input.newPassword, BCRYPT_ROUNDS) },
  });
}

export async function connectedAccounts(userId: string): Promise<ConnectedAccount[]> {
  const accounts = await prisma.oAuthAccount.findMany({ where: { userId } });
  return accounts.map((account) => ({
    provider: account.provider,
    connectedAt: account.createdAt.toISOString(),
  }));
}

export async function unlinkAccount(userId: string, provider: "GOOGLE" | "GITHUB"): Promise<void> {
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    include: { oauthAccounts: true },
  });
  const target = user.oauthAccounts.find((account) => account.provider === provider);
  if (!target) throw ApiError.notFound("That account is not connected");
  // Never strand the user without a way to sign in.
  if (!user.passwordHash && user.oauthAccounts.length === 1) {
    throw ApiError.badRequest("Set a password first — this is your only way to sign in");
  }
  await prisma.oAuthAccount.delete({ where: { id: target.id } });
}

export async function exportData(userId: string): Promise<Record<string, unknown>> {
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    include: {
      memberships: { include: { workspace: { select: { id: true, name: true, slug: true } } } },
      boardsCreated: { select: { id: true, title: true, workspaceId: true, createdAt: true } },
      comments: true,
      commentReplies: true,
      chatMessages: { where: { deletedAt: null } },
      filesUploaded: { where: { deletedAt: null } },
      oauthAccounts: { select: { provider: true, createdAt: true } },
    },
  });
  const { passwordHash: _passwordHash, ...safeUser } = user;
  return {
    exportedAt: new Date().toISOString(),
    format: "flowboard-account-export/v1",
    ...safeUser,
  };
}

export async function deleteAccount(userId: string, password?: string): Promise<void> {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  if (user.passwordHash) {
    if (!password) throw ApiError.badRequest("Password is required to delete your account");
    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) throw ApiError.badRequest("Password is incorrect");
  }
  // Cascades: memberships, tokens, notifications. Owned workspaces cascade
  // too (documented) — the UI warns owners to transfer ownership first.
  await prisma.user.delete({ where: { id: userId } });
}
