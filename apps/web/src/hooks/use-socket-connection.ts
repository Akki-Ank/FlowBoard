"use client";

/** Owns the socket connection lifecycle: connect once authenticated, disconnect on sign-out. */
import { useEffect } from "react";
import { connectSocket, disconnectSocket } from "@/services/socket/client";
import { useAuthStore } from "@/stores/auth-store";

export function useSocketConnection(): void {
  const status = useAuthStore((state) => state.status);

  useEffect(() => {
    if (status !== "authenticated") return;
    connectSocket();
    return () => disconnectSocket();
  }, [status]);
}
