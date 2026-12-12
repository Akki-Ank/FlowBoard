/**
 * Socket.IO gateway: JWT authentication, Redis pub/sub adapter, presence
 * heartbeats, and delegation to domain socket handlers.
 */
import type http from "node:http";
import { Server } from "socket.io";
import { createAdapter } from "@socket.io/redis-adapter";
import { roomFor } from "@flowboard/shared";
import { env } from "../config/env";
import { verifyAccessToken } from "../utils/jwt";
import { logger } from "../utils/logger";
import { prisma } from "../utils/prisma";
import { redisClient } from "../utils/redis";
import { registerBoardHandlers } from "./board.handlers";
import { registerChatHandlers } from "./chat.handlers";
import { bridgeDomainEvents } from "./domain-events";
import { presenceUserOf, setUserOffline, touchUserOnline } from "./presence";
import type { Gateway } from "./room-access";

export function createGateway(server: http.Server): Gateway {
  const io: Gateway = new Server(server, {
    cors: { origin: env.WEB_URL, credentials: true },
    pingInterval: 25_000,
    pingTimeout: 20_000,
  });

  if (redisClient) {
    const pub = redisClient.duplicate();
    const sub = redisClient.duplicate();
    io.adapter(createAdapter(pub, sub));
    logger.info("Socket.IO Redis adapter enabled");
  }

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
      socket.data = {
        userId: user.id,
        name: user.name,
        avatarUrl: user.avatarUrl,
        color: presence.color,
      };
      next();
    } catch {
      next(new Error("unauthorized"));
    }
  });

  io.on("connection", (socket) => {
    const me = socket.data;
    const presenceMe = {
      id: me.userId,
      name: me.name,
      avatarUrl: me.avatarUrl,
      color: me.color,
    };

    void socket.join(roomFor.user(me.userId));
    void touchUserOnline(me.userId);
    socket.conn.on("heartbeat", () => void touchUserOnline(me.userId));

    registerChatHandlers(socket, presenceMe);
    registerBoardHandlers(io, socket, presenceMe);

    socket.on("disconnect", () => {
      void (async () => {
        const remaining = await io.in(roomFor.user(me.userId)).fetchSockets();
        if (remaining.length === 0) await setUserOffline(me.userId);
      })();
    });
  });

  bridgeDomainEvents(io);
  return io;
}
