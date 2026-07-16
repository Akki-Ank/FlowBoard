/**
 * Typed Socket.IO contract — both the server's `Server<...>` and the web
 * client's `Socket<...>` are parameterized with these maps, so event names
 * and payloads are compile-checked on both sides. See docs/REALTIME.md.
 */
import type {
  ActivityEntry,
  BoardOp,
  ChatMessageInfo,
  CommentInfo,
  NotificationInfo,
  PresenceUser,
} from "../types/index.js";

export interface JoinAck {
  ok: boolean;
  error?: string;
  presence?: BoardPresence[];
}

export interface BoardPresence {
  user: PresenceUser;
  selection: string[];
}

export interface ClientToServerEvents {
  "workspace:join": (payload: { workspaceId: string }, ack: (res: JoinAck) => void) => void;
  "workspace:leave": (payload: { workspaceId: string }) => void;

  "board:join": (payload: { boardId: string }, ack: (res: JoinAck) => void) => void;
  "board:leave": (payload: { boardId: string }) => void;

  "cursor:move": (payload: { boardId: string; x: number; y: number }) => void;
  "selection:change": (payload: { boardId: string; objectIds: string[] }) => void;

  "objects:op": (
    payload: { boardId: string; ops: BoardOp[] },
    ack?: (res: { ok: boolean; error?: string }) => void,
  ) => void;
  /** Unpersisted high-frequency transforms mid-drag (volatile). */
  "objects:drag": (payload: { boardId: string; id: string; x: number; y: number; rotation?: number }) => void;

  "chat:send": (
    payload: {
      workspaceId: string;
      body: string;
      parentId?: string | null;
      mentions?: string[];
      attachments?: ChatMessageInfo["attachments"];
    },
    ack: (res: { ok: boolean; message?: ChatMessageInfo; error?: string }) => void,
  ) => void;
  "chat:typing": (payload: { workspaceId: string; isTyping: boolean }) => void;
}

export interface ServerToClientEvents {
  "presence:state": (payload: { room: string; presence: BoardPresence[] }) => void;
  "presence:join": (payload: { room: string; user: PresenceUser }) => void;
  "presence:leave": (payload: { room: string; userId: string }) => void;

  "cursor:update": (payload: { boardId: string; userId: string; x: number; y: number }) => void;
  "selection:update": (payload: { boardId: string; userId: string; objectIds: string[] }) => void;

  "objects:applied": (payload: { boardId: string; userId: string; ops: BoardOp[]; serverTime: string }) => void;
  "objects:drag": (payload: { boardId: string; userId: string; id: string; x: number; y: number; rotation?: number }) => void;
  "board:meta": (payload: {
    boardId: string;
    title?: string;
    background?: { color: string; grid: "dots" | "lines" | "none"; gridSize: number };
    deleted?: boolean;
  }) => void;

  "chat:new": (message: ChatMessageInfo) => void;
  "chat:updated": (message: ChatMessageInfo) => void;
  "chat:deleted": (payload: { workspaceId: string; messageId: string; parentId: string | null }) => void;
  "chat:typing": (payload: { workspaceId: string; user: PresenceUser; isTyping: boolean }) => void;

  "comment:new": (comment: CommentInfo) => void;
  "comment:updated": (comment: CommentInfo) => void;
  "comment:deleted": (payload: { boardId: string; commentId: string }) => void;

  "notification:new": (notification: NotificationInfo) => void;
  "activity:new": (entry: ActivityEntry) => void;
}

/** Data attached to each authenticated socket on the server. */
export interface SocketData {
  userId: string;
  name: string;
  avatarUrl: string | null;
  color: string;
}

export const roomFor = {
  user: (userId: string) => `user:${userId}`,
  workspace: (workspaceId: string) => `ws:${workspaceId}`,
  board: (boardId: string) => `board:${boardId}`,
} as const;
