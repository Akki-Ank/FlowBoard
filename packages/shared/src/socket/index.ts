/**
 * Typed Socket.IO contract and single-source-of-truth event catalog.
 * Both the server's `Server<...>` and the web client's `Socket<...>` are
 * parameterized with these maps so event names and payloads are compile-checked.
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
  /** Join a workspace room to receive chat, typing, and activity events. */
  "workspace:join": (payload: { workspaceId: string }, ack: (res: JoinAck) => void) => void;
  /** Leave a workspace room and notify peers. */
  "workspace:leave": (payload: { workspaceId: string }) => void;

  /** Join a board room; returns current collaborator presence in ack. */
  "board:join": (payload: { boardId: string }, ack: (res: JoinAck) => void) => void;
  /** Leave a board room and remove socket presence. */
  "board:leave": (payload: { boardId: string }) => void;

  /** Broadcast pointer coordinates on a board (client-throttled, volatile). */
  "cursor:move": (payload: { boardId: string; x: number; y: number }) => void;
  /** Broadcast the caller's selected object IDs on a board. */
  "selection:change": (payload: { boardId: string; objectIds: string[] }) => void;

  /** Persist and broadcast a batch of board canvas operations. */
  "objects:op": (
    payload: { boardId: string; ops: BoardOp[] },
    ack?: (res: { ok: boolean; error?: string }) => void,
  ) => void;
  /** Unpersisted high-frequency transforms mid-drag (volatile). */
  "objects:drag": (payload: {
    boardId: string;
    id: string;
    x: number;
    y: number;
    rotation?: number;
  }) => void;

  /** Persist and broadcast a workspace chat message. */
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
  /** Broadcast typing indicator inside a workspace channel (volatile). */
  "chat:typing": (payload: { workspaceId: string; isTyping: boolean }) => void;
}

export interface ServerToClientEvents {
  /** Full presence snapshot for a room. */
  "presence:state": (payload: { room: string; presence: BoardPresence[] }) => void;
  /** A collaborator joined a workspace or board room. */
  "presence:join": (payload: { room: string; user: PresenceUser }) => void;
  /** A collaborator left a workspace or board room. */
  "presence:leave": (payload: { room: string; userId: string }) => void;

  /** Remote collaborator pointer coordinates on a board. */
  "cursor:update": (payload: { boardId: string; userId: string; x: number; y: number }) => void;
  /** Remote collaborator object selection update. */
  "selection:update": (payload: { boardId: string; userId: string; objectIds: string[] }) => void;

  /** Committed canvas operations from another collaborator. */
  "objects:applied": (payload: {
    boardId: string;
    userId: string;
    ops: BoardOp[];
    serverTime: string;
  }) => void;
  /** Live unpersisted mid-drag object preview from another collaborator. */
  "objects:drag": (payload: {
    boardId: string;
    userId: string;
    id: string;
    x: number;
    y: number;
    rotation?: number;
  }) => void;
  /** Board title, background, or deletion metadata changed. */
  "board:meta": (payload: {
    boardId: string;
    title?: string;
    background?: { color: string; grid: "dots" | "lines" | "none"; gridSize: number };
    deleted?: boolean;
  }) => void;

  /** New workspace chat message or thread reply. */
  "chat:new": (message: ChatMessageInfo) => void;
  /** Edited, pinned, or reacted chat message. */
  "chat:updated": (message: ChatMessageInfo) => void;
  /** Soft-deleted workspace chat message. */
  "chat:deleted": (payload: {
    workspaceId: string;
    messageId: string;
    parentId: string | null;
  }) => void;
  /** Remote user typing status in workspace chat. */
  "chat:typing": (payload: { workspaceId: string; user: PresenceUser; isTyping: boolean }) => void;

  /** New canvas comment thread created. */
  "comment:new": (comment: CommentInfo) => void;
  /** Canvas comment edited, replied to, or resolved/unresolved. */
  "comment:updated": (comment: CommentInfo) => void;
  /** Canvas comment deleted. */
  "comment:deleted": (payload: { boardId: string; commentId: string }) => void;

  /** New user-targeted notification pushed to `user:<id>`. */
  "notification:new": (notification: NotificationInfo) => void;
  /** New workspace activity log entry pushed to `ws:<id>`. */
  "activity:new": (entry: ActivityEntry) => void;
}

export interface SocketEventSpec {
  event: keyof ClientToServerEvents | keyof ServerToClientEvents;
  direction: "client -> server" | "server -> client";
  payload: string;
  purpose: string;
}

/** Single-source catalog documenting every realtime event, direction, and payload. */
export const SOCKET_EVENTS_CATALOG: readonly SocketEventSpec[] = [
  { event: "workspace:join", direction: "client -> server", payload: "{ workspaceId } + ack", purpose: "Join workspace room for chat/activity" },
  { event: "workspace:leave", direction: "client -> server", payload: "{ workspaceId }", purpose: "Leave workspace room" },
  { event: "board:join", direction: "client -> server", payload: "{ boardId } + ack(presence)", purpose: "Join board room and receive presence" },
  { event: "board:leave", direction: "client -> server", payload: "{ boardId }", purpose: "Leave board room and clear presence" },
  { event: "cursor:move", direction: "client -> server", payload: "{ boardId, x, y }", purpose: "Send throttled board pointer position" },
  { event: "selection:change", direction: "client -> server", payload: "{ boardId, objectIds }", purpose: "Sync selected object IDs" },
  { event: "objects:op", direction: "client -> server", payload: "{ boardId, ops } + ack", purpose: "Apply and persist canvas operations" },
  { event: "objects:drag", direction: "client -> server", payload: "{ boardId, id, x, y, rotation? }", purpose: "Stream mid-drag object preview" },
  { event: "chat:send", direction: "client -> server", payload: "{ workspaceId, body, parentId?, mentions?, attachments? } + ack", purpose: "Send workspace chat message" },
  { event: "chat:typing", direction: "client -> server", payload: "{ workspaceId, isTyping }", purpose: "Broadcast chat typing indicator" },
  { event: "presence:state", direction: "server -> client", payload: "{ room, presence }", purpose: "Initial room presence snapshot" },
  { event: "presence:join", direction: "server -> client", payload: "{ room, user }", purpose: "Notify room of collaborator join" },
  { event: "presence:leave", direction: "server -> client", payload: "{ room, userId }", purpose: "Notify room of collaborator leave" },
  { event: "cursor:update", direction: "server -> client", payload: "{ boardId, userId, x, y }", purpose: "Relay remote collaborator cursor" },
  { event: "selection:update", direction: "server -> client", payload: "{ boardId, userId, objectIds }", purpose: "Relay remote collaborator selection" },
  { event: "objects:applied", direction: "server -> client", payload: "{ boardId, userId, ops, serverTime }", purpose: "Broadcast committed canvas ops" },
  { event: "objects:drag", direction: "server -> client", payload: "{ boardId, userId, id, x, y, rotation? }", purpose: "Relay remote mid-drag transform" },
  { event: "board:meta", direction: "server -> client", payload: "{ boardId, title?, background?, deleted? }", purpose: "Broadcast board metadata changes" },
  { event: "chat:new", direction: "server -> client", payload: "ChatMessageInfo", purpose: "Broadcast new chat message or reply" },
  { event: "chat:updated", direction: "server -> client", payload: "ChatMessageInfo", purpose: "Broadcast chat edit, pin, or reaction" },
  { event: "chat:deleted", direction: "server -> client", payload: "{ workspaceId, messageId, parentId }", purpose: "Broadcast deleted chat message" },
  { event: "chat:typing", direction: "server -> client", payload: "{ workspaceId, user, isTyping }", purpose: "Relay typing indicator in workspace" },
  { event: "comment:new", direction: "server -> client", payload: "CommentInfo", purpose: "Broadcast new board comment" },
  { event: "comment:updated", direction: "server -> client", payload: "CommentInfo", purpose: "Broadcast comment edit/reply/resolve" },
  { event: "comment:deleted", direction: "server -> client", payload: "{ boardId, commentId }", purpose: "Broadcast deleted board comment" },
  { event: "notification:new", direction: "server -> client", payload: "NotificationInfo", purpose: "Push real-time user notification" },
  { event: "activity:new", direction: "server -> client", payload: "ActivityEntry", purpose: "Push workspace activity feed entry" },
] as const;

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
