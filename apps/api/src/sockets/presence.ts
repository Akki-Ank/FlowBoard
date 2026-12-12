/**
 * Presence bookkeeping on the shared KV store (Redis in prod, memory in
 * dev). Tracked per user (online anywhere?) and per board room (who's on
 * this canvas + their selection).
 */
import { collaboratorColor, REALTIME_TUNING, type BoardPresence, type PresenceUser } from "@flowboard/shared";
import { kv } from "../utils/redis";

const TTL = REALTIME_TUNING.presenceTtlSeconds;

const userKey = (userId: string): string => `presence:user:${userId}`;
const boardKey = (boardId: string): string => `presence:board:${boardId}`;

interface BoardPresenceEntry {
  user: PresenceUser;
  selection: string[];
  sockets: string[];
}

export function presenceUserOf(user: { id: string; name: string; avatarUrl: string | null }): PresenceUser {
  return { ...user, color: collaboratorColor(user.id) };
}

/** Mark a user online (refreshed by socket heartbeats). */
export async function touchUserOnline(userId: string): Promise<void> {
  await kv.set(userKey(userId), "1", TTL);
}

export async function setUserOffline(userId: string): Promise<void> {
  await kv.del(userKey(userId));
}

export async function isUserOnline(userId: string): Promise<boolean> {
  return (await kv.get(userKey(userId))) !== null;
}

export async function joinBoardPresence(
  boardId: string,
  socketId: string,
  user: PresenceUser,
): Promise<void> {
  const key = boardKey(boardId);
  const existing = await kv.hgetall(key);
  const entry: BoardPresenceEntry = existing[user.id]
    ? (JSON.parse(existing[user.id] as string) as BoardPresenceEntry)
    : { user, selection: [], sockets: [] };
  if (!entry.sockets.includes(socketId)) entry.sockets.push(socketId);
  await kv.hset(key, user.id, JSON.stringify(entry));
  await kv.expire(key, TTL * 4);
}

/** Returns true when the user has fully left the board (no sockets remain). */
export async function leaveBoardPresence(
  boardId: string,
  socketId: string,
  userId: string,
): Promise<boolean> {
  const key = boardKey(boardId);
  const raw = (await kv.hgetall(key))[userId];
  if (!raw) return true;
  const entry = JSON.parse(raw) as BoardPresenceEntry;
  entry.sockets = entry.sockets.filter((id) => id !== socketId);
  if (entry.sockets.length === 0) {
    await kv.hdel(key, userId);
    return true;
  }
  await kv.hset(key, userId, JSON.stringify(entry));
  return false;
}

export async function updateBoardSelection(
  boardId: string,
  userId: string,
  selection: string[],
): Promise<void> {
  const key = boardKey(boardId);
  const raw = (await kv.hgetall(key))[userId];
  if (!raw) return;
  const entry = JSON.parse(raw) as BoardPresenceEntry;
  entry.selection = selection;
  await kv.hset(key, userId, JSON.stringify(entry));
}

export async function boardPresenceState(boardId: string): Promise<BoardPresence[]> {
  const entries = await kv.hgetall(boardKey(boardId));
  return Object.values(entries).map((raw) => {
    const entry = JSON.parse(raw) as BoardPresenceEntry;
    return { user: entry.user, selection: entry.selection };
  });
}
