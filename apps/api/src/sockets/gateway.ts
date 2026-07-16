/**
 * Socket.IO gateway — realtime entrypoint per docs/REALTIME.md.
 * Authenticates sockets with the access JWT, manages workspace/board rooms,
 * relays presence/cursors/ops/chat, and forwards domain events from REST.
 */
import type http from "node:http";
import { Server } from "socket.io";
import { createAdapter } from "@socket.io/redis-adapter";
import {
  boardOpsSchema,
  can,
  roomFor,
  sendMessageSchema,
  type ClientToServerEvents,
  type ServerToClientEvents,
  type SocketData,
} from "@flowboard/shared";
import { env } from "../config/env";
import { logger } from "../lib/logger";
import { prisma } from "../lib/prisma";
import { redisClient } from "../lib/redis";
import { verifyAccessToken } from "../lib/jwt";
import { domainEvents } from "../lib/events";
import { applyOps } from "../modules/boards/objects.service";
import { sendMessage } from "../modules/chat/chat.service";
import {
  boardPresenceState,
  joinBoardPresence,
  leaveBoardPresence,
  presenceUserOf,
  setUserOffline,
  touchUserOnline,
  updateBoardSelection,
} from "./presence";

type Gateway = Server<ClientToServerEvents, ServerToClientEvents, Record<string, never>, SocketData>;

async function membershipRole(userId: string, workspaceId: string) {
  const member = await prisma.workspaceMember.findUnique({
    where: { workspaceId_userId: { workspaceId, userId } },
    select: { role: true, workspace: { select: { deletedAt: true } } },
  });
  if (!member || member.workspace.deletedAt) return null;
  return member.role;
}

async function boardContext(userId: string, boardId: string) {
  const board = await prisma.board.findFirst({
    where: { id: boardId, deletedAt: null },
    select: { workspaceId: true },
  });
  if (!board) return null;
  const role = await membershipRole(userId, board.workspaceId);
  if (!role) return null;
  return { workspaceId: board.workspaceId, role };
}

export function createGateway(server: http.Server): Gateway {
  const io: Gateway = new Server(server, {
    cors: { origin: env.WEB_URL, credentials: true },
    pingInterval: 25_000,
    pingTimeout: 20_000,
  });

  // Horizontal scaling: fan events out across instances through Redis.
  if (redisClient) {
    const pub = redisClient.duplicate();
    const sub = redisClient.duplicate();
    io.adapter(createAdapter(pub, sub));
    logger.info("Socket.IO Redis adapter enabled");
  }

  // --- Authentication -----------------------------------------------------
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token as string | undefined;
      if (!token) throw new Error("missing token");
      const { sub } = verifyAccessToken(token);
      const user = await prisma.user.findUnique({
        where: { id: sub },
        select: { id: true, name: true, avatarUrl: true },
      });
      if (!user) throw new Error("user not found");
      const presence = presenceUserOf(user);
      socket.data = { userId: user.id, name: user.name, avatarUrl: user.avatarUrl, color: presence.color };
      next();
    } catch {
      next(new Error("unauthorized"));
    }
  });

  io.on("connection", (socket) => {
    const me = socket.data;
    const presenceMe = { id: me.userId, name: me.name, avatarUrl: me.avatarUrl, color: me.color };
    void socket.join(roomFor.user(me.userId));
    void touchUserOnline(me.userId);

    // Heartbeat: refresh the online TTL on every ping round-trip.
    socket.conn.on("heartbeat", () => void touchUserOnline(me.userId));

    /** Board rooms this socket currently occupies (for disconnect cleanup). */
    const joinedBoards = new Set<string>();

    // --- Workspace rooms ----------------------------------------------------
    socket.on("workspace:join", async ({ workspaceId }, ack) => {
      const role = await membershipRole(me.userId, workspaceId);
      if (!role) {
        ack({ ok: false, error: "not a member" });
        return;
      }
      await socket.join(roomFor.workspace(workspaceId));
      socket.to(roomFor.workspace(workspaceId)).emit("presence:join", {
        room: roomFor.workspace(workspaceId),
        user: presenceMe,
      });
      ack({ ok: true });
    });

    socket.on("workspace:leave", ({ workspaceId }) => {
      void socket.leave(roomFor.workspace(workspaceId));
      socket.to(roomFor.workspace(workspaceId)).emit("presence:leave", {
        room: roomFor.workspace(workspaceId),
        userId: me.userId,
      });
    });

    // --- Board rooms ----------------------------------------------------------
    socket.on("board:join", async ({ boardId }, ack) => {
      const ctx = await boardContext(me.userId, boardId);
      if (!ctx) {
        ack({ ok: false, error: "not a member" });
        return;
      }
      await socket.join(roomFor.board(boardId));
      joinedBoards.add(boardId);
      await joinBoardPresence(boardId, socket.id, presenceMe);
      const presence = await boardPresenceState(boardId);
      socket.to(roomFor.board(boardId)).emit("presence:join", {
        room: roomFor.board(boardId),
        user: presenceMe,
      });
      ack({ ok: true, presence });
    });

    const leaveBoard = async (boardId: string): Promise<void> => {
      await socket.leave(roomFor.board(boardId));
      joinedBoards.delete(boardId);
      const fullyLeft = await leaveBoardPresence(boardId, socket.id, me.userId);
      if (fullyLeft) {
        socket.to(roomFor.board(boardId)).emit("presence:leave", {
          room: roomFor.board(boardId),
          userId: me.userId,
        });
      }
    };

    socket.on("board:leave", ({ boardId }) => void leaveBoard(boardId));

    // --- Cursor & selection (volatile, high-frequency) --------------------------
    socket.on("cursor:move", ({ boardId, x, y }) => {
      if (!joinedBoards.has(boardId)) return;
      socket.volatile.to(roomFor.board(boardId)).emit("cursor:update", {
        boardId,
        userId: me.userId,
        x,
        y,
      });
    });

    socket.on("selection:change", ({ boardId, objectIds }) => {
      if (!joinedBoards.has(boardId)) return;
      void updateBoardSelection(boardId, me.userId, objectIds);
      socket.to(roomFor.board(boardId)).emit("selection:update", {
        boardId,
        userId: me.userId,
        objectIds,
      });
    });

    // --- Canvas ops -----------------------------------------------------------
    socket.on("objects:op", async (payload, ack) => {
      try {
        const parsed = boardOpsSchema.parse(payload);
        const boardId = parsed.boardId;
        // The wire schema omits server-owned fields (createdById, updatedAt);
        // applyOps fills them, so the narrowing cast is sound.
        const ops = parsed.ops as unknown as import("@flowboard/shared").BoardOp[];
        if (!joinedBoards.has(boardId)) throw new Error("join the board first");
        const ctx = await boardContext(me.userId, boardId);
        if (!ctx || !can(ctx.role, "canvas.edit")) throw new Error("no canvas edit permission");
        await applyOps(boardId, me.userId, ops);
        socket.to(roomFor.board(boardId)).emit("objects:applied", {
          boardId,
          userId: me.userId,
          ops,
          serverTime: new Date().toISOString(),
        });
        ack?.({ ok: true });
      } catch (error) {
        ack?.({ ok: false, error: error instanceof Error ? error.message : "op failed" });
      }
    });

    socket.on("objects:drag", ({ boardId, id, x, y, rotation }) => {
      if (!joinedBoards.has(boardId)) return;
      socket.volatile.to(roomFor.board(boardId)).emit("objects:drag", {
        boardId,
        userId: me.userId,
        id,
        x,
        y,
        rotation,
      });
    });

    // --- Chat -------------------------------------------------------------------
    socket.on("chat:send", async (payload, ack) => {
      try {
        const input = sendMessageSchema.parse(payload);
        const role = await membershipRole(me.userId, payload.workspaceId);
        if (!role || !can(role, "chat.send")) throw new Error("no chat permission");
        const message = await sendMessage(me.userId, payload.workspaceId, input);
        ack({ ok: true, message });
      } catch (error) {
        ack({ ok: false, error: error instanceof Error ? error.message : "send failed" });
      }
    });

    socket.on("chat:typing", ({ workspaceId, isTyping }) => {
      socket.volatile.to(roomFor.workspace(workspaceId)).emit("chat:typing", {
        workspaceId,
        user: presenceMe,
        isTyping,
      });
    });

    // --- Disconnect ---------------------------------------------------------------
    socket.on("disconnect", () => {
      void (async () => {
        for (const boardId of joinedBoards) {
          const fullyLeft = await leaveBoardPresence(boardId, socket.id, me.userId);
          if (fullyLeft) {
            io.to(roomFor.board(boardId)).emit("presence:leave", {
              room: roomFor.board(boardId),
              userId: me.userId,
            });
          }
        }
        // Only mark offline when no other sockets remain for this user.
        const remaining = await io.in(roomFor.user(me.userId)).fetchSockets();
        if (remaining.length === 0) await setUserOffline(me.userId);
      })();
    });
  });

  // --- Domain events from REST ------------------------------------------------
  domainEvents.on("notification:new", ({ userId, notification }) => {
    io.to(roomFor.user(userId)).emit("notification:new", notification);
  });
  domainEvents.on("activity:new", (entry) => {
    io.to(roomFor.workspace(entry.workspaceId)).emit("activity:new", entry);
  });
  domainEvents.on("chat:new", (message) => {
    io.to(roomFor.workspace(message.workspaceId)).emit("chat:new", message);
  });
  domainEvents.on("chat:updated", (message) => {
    io.to(roomFor.workspace(message.workspaceId)).emit("chat:updated", message);
  });
  domainEvents.on("chat:deleted", (payload) => {
    io.to(roomFor.workspace(payload.workspaceId)).emit("chat:deleted", payload);
  });
  domainEvents.on("comment:new", (comment) => {
    io.to(roomFor.board(comment.boardId)).emit("comment:new", comment);
  });
  domainEvents.on("comment:updated", (comment) => {
    io.to(roomFor.board(comment.boardId)).emit("comment:updated", comment);
  });
  domainEvents.on("comment:deleted", (payload) => {
    io.to(roomFor.board(payload.boardId)).emit("comment:deleted", payload);
  });
  domainEvents.on("board:meta", ({ workspaceId: _workspaceId, ...payload }) => {
    io.to(roomFor.board(payload.boardId)).emit("board:meta", payload);
  });

  return io;
}
