/**
 * Authentication business logic: credentials, refresh-token rotation with
 * reuse detection, email verification, password reset, session management.
 */
import bcrypt from "bcryptjs";
import type { User } from "@prisma/client";
import { prisma } from "../../lib/prisma";
import { ApiError } from "../../lib/errors";
import { signAccessToken } from "../../lib/jwt";
import { generateOpaqueToken, hashToken } from "../../lib/tokens";
import { mailer } from "../../lib/mailer";
import { logger } from "../../lib/logger";
import { REFRESH_TOKEN_TTL_DAYS } from "../../config/env";
import { toCurrentUser } from "../../lib/serializers";
import type { AuthResponse, SessionInfo } from "@flowboard/shared";

const BCRYPT_ROUNDS = 12;
const VERIFY_TTL_MS = 24 * 60 * 60 * 1000;
const RESET_TTL_MS = 60 * 60 * 1000;

export interface RequestContext {
  userAgent: string | null;
  ip: string | null;
}

export interface IssuedTokens extends AuthResponse {
  refreshToken: string;
}

// ---------------------------------------------------------------------------
// Token issuance & rotation
// ---------------------------------------------------------------------------

async function issueTokens(user: User, ctx: RequestContext): Promise<IssuedTokens> {
  const raw = generateOpaqueToken();
  await prisma.refreshToken.create({
    data: {
      userId: user.id,
      tokenHash: hashToken(raw),
      userAgent: ctx.userAgent?.slice(0, 300) ?? null,
      ip: ctx.ip,
      expiresAt: new Date(Date.now() + REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000),
    },
  });
  return {
    user: toCurrentUser(user),
    accessToken: signAccessToken(user.id),
    refreshToken: raw,
  };
}

export async function rotateRefreshToken(raw: string, ctx: RequestContext): Promise<IssuedTokens> {
  const tokenHash = hashToken(raw);
  const stored = await prisma.refreshToken.findUnique({
    where: { tokenHash },
    include: { user: true },
  });

  if (!stored) throw ApiError.unauthorized("Session not found — please sign in again");

  // Reuse of a rotated token = likely theft. Kill every session for safety.
  if (stored.revokedAt) {
    logger.warn("Refresh token reuse detected — revoking all sessions", { userId: stored.userId });
    await prisma.refreshToken.updateMany({
      where: { userId: stored.userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    throw ApiError.unauthorized("Session invalidated — please sign in again");
  }

  if (stored.expiresAt < new Date()) {
    throw ApiError.unauthorized("Session expired — please sign in again");
  }

  const next = await issueTokens(stored.user, ctx);
  const replacement = await prisma.refreshToken.findUnique({
    where: { tokenHash: hashToken(next.refreshToken) },
    select: { id: true },
  });
  await prisma.refreshToken.update({
    where: { id: stored.id },
    data: { revokedAt: new Date(), replacedById: replacement?.id, lastUsedAt: new Date() },
  });
  return next;
}

export async function revokeRefreshToken(raw: string): Promise<void> {
  await prisma.refreshToken.updateMany({
    where: { tokenHash: hashToken(raw), revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

// ---------------------------------------------------------------------------
// Credentials
// ---------------------------------------------------------------------------

export async function register(
  input: { name: string; email: string; password: string },
  ctx: RequestContext,
): Promise<IssuedTokens> {
  const existing = await prisma.user.findUnique({ where: { email: input.email } });
  if (existing) throw ApiError.conflict("An account with this email already exists");

  const user = await prisma.user.create({
    data: {
      name: input.name,
      email: input.email,
      passwordHash: await bcrypt.hash(input.password, BCRYPT_ROUNDS),
    },
  });

  await sendVerificationEmail(user);
  return issueTokens(user, ctx);
}

export async function login(
  input: { email: string; password: string },
  ctx: RequestContext,
): Promise<IssuedTokens> {
  const user = await prisma.user.findUnique({ where: { email: input.email } });
  // Constant-shape failure: never reveal which part was wrong.
  const invalid = ApiError.unauthorized("Incorrect email or password");
  if (!user?.passwordHash) throw invalid;
  const ok = await bcrypt.compare(input.password, user.passwordHash);
  if (!ok) throw invalid;
  return issueTokens(user, ctx);
}

// ---------------------------------------------------------------------------
// Email verification
// ---------------------------------------------------------------------------

async function sendVerificationEmail(user: User): Promise<void> {
  const raw = generateOpaqueToken();
  await prisma.authToken.create({
    data: {
      userId: user.id,
      type: "EMAIL_VERIFY",
      tokenHash: hashToken(raw),
      expiresAt: new Date(Date.now() + VERIFY_TTL_MS),
    },
  });
  await mailer.verification(user.email, user.name, raw);
}

export async function resendVerification(userId: string): Promise<void> {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  if (user.emailVerifiedAt) throw ApiError.badRequest("Email is already verified");
  await sendVerificationEmail(user);
}

export async function verifyEmail(rawToken: string): Promise<void> {
  const token = await prisma.authToken.findUnique({ where: { tokenHash: hashToken(rawToken) } });
  if (!token || token.type !== "EMAIL_VERIFY" || token.usedAt || token.expiresAt < new Date()) {
    throw ApiError.badRequest("This verification link is invalid or has expired");
  }
  await prisma.$transaction([
    prisma.authToken.update({ where: { id: token.id }, data: { usedAt: new Date() } }),
    prisma.user.update({ where: { id: token.userId }, data: { emailVerifiedAt: new Date() } }),
  ]);
}

// ---------------------------------------------------------------------------
// Password reset
// ---------------------------------------------------------------------------

export async function forgotPassword(email: string): Promise<void> {
  const user = await prisma.user.findUnique({ where: { email } });
  // Always succeed outwardly — never leak whether the email exists.
  if (!user) return;
  const raw = generateOpaqueToken();
  await prisma.authToken.create({
    data: {
      userId: user.id,
      type: "PASSWORD_RESET",
      tokenHash: hashToken(raw),
      expiresAt: new Date(Date.now() + RESET_TTL_MS),
    },
  });
  await mailer.passwordReset(user.email, user.name, raw);
}

export async function resetPassword(rawToken: string, password: string): Promise<void> {
  const token = await prisma.authToken.findUnique({ where: { tokenHash: hashToken(rawToken) } });
  if (!token || token.type !== "PASSWORD_RESET" || token.usedAt || token.expiresAt < new Date()) {
    throw ApiError.badRequest("This reset link is invalid or has expired");
  }
  await prisma.$transaction([
    prisma.authToken.update({ where: { id: token.id }, data: { usedAt: new Date() } }),
    prisma.user.update({
      where: { id: token.userId },
      data: { passwordHash: await bcrypt.hash(password, BCRYPT_ROUNDS) },
    }),
    // A reset means the old credentials may be compromised — end every session.
    prisma.refreshToken.updateMany({
      where: { userId: token.userId, revokedAt: null },
      data: { revokedAt: new Date() },
    }),
  ]);
}

// ---------------------------------------------------------------------------
// Sessions
// ---------------------------------------------------------------------------

export async function listSessions(userId: string, currentRefreshRaw: string | null): Promise<SessionInfo[]> {
  const currentHash = currentRefreshRaw ? hashToken(currentRefreshRaw) : null;
  const sessions = await prisma.refreshToken.findMany({
    where: { userId, revokedAt: null, expiresAt: { gt: new Date() } },
    orderBy: { lastUsedAt: "desc" },
  });
  return sessions.map((session) => ({
    id: session.id,
    userAgent: session.userAgent,
    ip: session.ip,
    lastUsedAt: session.lastUsedAt.toISOString(),
    createdAt: session.createdAt.toISOString(),
    current: currentHash !== null && session.tokenHash === currentHash,
  }));
}

export async function revokeSession(userId: string, sessionId: string): Promise<void> {
  const result = await prisma.refreshToken.updateMany({
    where: { id: sessionId, userId, revokedAt: null },
    data: { revokedAt: new Date() },
  });
  if (result.count === 0) throw ApiError.notFound("Session not found");
}

export async function revokeOtherSessions(userId: string, currentRefreshRaw: string | null): Promise<void> {
  const currentHash = currentRefreshRaw ? hashToken(currentRefreshRaw) : "";
  await prisma.refreshToken.updateMany({
    where: { userId, revokedAt: null, tokenHash: { not: currentHash } },
    data: { revokedAt: new Date() },
  });
}

// ---------------------------------------------------------------------------
// OAuth account upsert (used by oauth.service)
// ---------------------------------------------------------------------------

export async function upsertOAuthUser(
  provider: "GOOGLE" | "GITHUB",
  profile: { providerAccountId: string; email: string; name: string; avatarUrl: string | null },
  ctx: RequestContext,
): Promise<IssuedTokens> {
  const linked = await prisma.oAuthAccount.findUnique({
    where: { provider_providerAccountId: { provider, providerAccountId: profile.providerAccountId } },
    include: { user: true },
  });
  if (linked) return issueTokens(linked.user, ctx);

  const existingByEmail = await prisma.user.findUnique({ where: { email: profile.email } });
  if (existingByEmail) {
    const alreadyHasProvider = await prisma.oAuthAccount.findUnique({
      where: { provider_userId: { provider, userId: existingByEmail.id } },
    });
    if (alreadyHasProvider) {
      throw ApiError.conflict(`This email is already linked to a different ${provider} account`);
    }
    await prisma.oAuthAccount.create({
      data: { provider, providerAccountId: profile.providerAccountId, userId: existingByEmail.id },
    });
    const user = existingByEmail.emailVerifiedAt
      ? existingByEmail
      : await prisma.user.update({
          where: { id: existingByEmail.id },
          data: { emailVerifiedAt: new Date() },
        });
    return issueTokens(user, ctx);
  }

  const user = await prisma.user.create({
    data: {
      email: profile.email,
      name: profile.name,
      avatarUrl: profile.avatarUrl,
      emailVerifiedAt: new Date(), // the provider vouched for this address
      oauthAccounts: {
        create: { provider, providerAccountId: profile.providerAccountId },
      },
    },
  });
  return issueTokens(user, ctx);
}
