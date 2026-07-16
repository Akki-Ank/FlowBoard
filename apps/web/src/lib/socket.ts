/**
 * Socket.IO client singleton. Connects lazily with the current access token
 * and re-authenticates (fresh token) on every reconnect attempt.
 */
import { io, type Socket } from "socket.io-client";
import type { ClientToServerEvents, ServerToClientEvents } from "@flowboard/shared";
import { authStore } from "@/stores/auth-store";
import { refreshSession } from "./api";

export type AppSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL ?? "http://localhost:4000";

let socket: AppSocket | null = null;

export function getSocket(): AppSocket {
  if (socket) return socket;

  socket = io(SOCKET_URL, {
    autoConnect: false,
    transports: ["websocket", "polling"],
    reconnectionAttempts: 10,
    reconnectionDelay: 800,
    reconnectionDelayMax: 8000,
    auth: (cb) => cb({ token: authStore.getToken() }),
  });

  // An expired token surfaces as "unauthorized" — refresh, then retry.
  socket.on("connect_error", (error) => {
    if (error.message === "unauthorized") {
      void refreshSession().then((token) => {
        if (token && socket && !socket.connected) socket.connect();
      });
    }
  });

  return socket;
}

export function connectSocket(): AppSocket {
  const instance = getSocket();
  if (!instance.connected) instance.connect();
  return instance;
}

export function disconnectSocket(): void {
  socket?.disconnect();
}
