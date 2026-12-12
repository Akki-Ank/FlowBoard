/**
 * Socket.IO client singleton. Connects lazily with the current access token
 * and refreshes the token automatically when an unauthorized handshake occurs.
 */
import { io, type Socket } from "socket.io-client";
import type { ClientToServerEvents, ServerToClientEvents } from "@flowboard/shared";
import { refreshSession } from "@/services/api/client";
import { authStore } from "@/stores/auth-store";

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
