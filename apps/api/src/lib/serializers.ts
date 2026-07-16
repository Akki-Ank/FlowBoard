/**
 * Prisma row → shared DTO mapping. Every response shape the web app consumes
 * is produced here so serialization stays consistent across modules.
 */
import type { User } from "@prisma/client";
import {
  DEFAULT_USER_PREFERENCES,
  type CurrentUser,
  type PublicUser,
  type UserPreferences,
} from "@flowboard/shared";

export function toPublicUser(user: Pick<User, "id" | "name" | "avatarUrl">): PublicUser {
  return { id: user.id, name: user.name, avatarUrl: user.avatarUrl };
}

export function mergePreferences(raw: unknown): UserPreferences {
  const stored = (raw ?? {}) as Partial<UserPreferences>;
  return {
    ...DEFAULT_USER_PREFERENCES,
    ...stored,
    notifications: {
      ...DEFAULT_USER_PREFERENCES.notifications,
      ...(stored.notifications ?? {}),
    },
  };
}

export function toCurrentUser(user: User): CurrentUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    avatarUrl: user.avatarUrl,
    bannerUrl: user.bannerUrl,
    bio: user.bio,
    emailVerified: user.emailVerifiedAt !== null,
    hasPassword: user.passwordHash !== null,
    preferences: mergePreferences(user.preferences),
    createdAt: user.createdAt.toISOString(),
  };
}
