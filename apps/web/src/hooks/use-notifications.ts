"use client";

/** Notification inbox: paginated list, unread count, read/mark-all, live push via socket. */
import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { notificationsApi } from "@/services/api";
import { getSocket } from "@/services/socket/client";
import { useAuthStore } from "@/stores/auth-store";

export function useUnreadCount() {
  const isAuthenticated = useAuthStore((state) => state.status === "authenticated");
  return useQuery({
    queryKey: ["notifications", "unread-count"],
    queryFn: () => notificationsApi.unreadCount(),
    enabled: isAuthenticated,
    refetchInterval: 60_000,
  });
}

export function useNotifications(unreadOnly = false) {
  return useQuery({
    queryKey: ["notifications", "list", unreadOnly],
    queryFn: () => notificationsApi.list(unreadOnly),
  });
}

export function useMarkNotificationRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => notificationsApi.markRead(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
  });
}

export function useMarkAllNotificationsRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => notificationsApi.markAllRead(),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
  });
}

export function useNotificationSocket(): void {
  const queryClient = useQueryClient();
  const isAuthenticated = useAuthStore((state) => state.status === "authenticated");

  useEffect(() => {
    if (!isAuthenticated) return;
    const socket = getSocket();
    const onNew = (): void => {
      void queryClient.invalidateQueries({ queryKey: ["notifications"] });
    };
    socket.on("notification:new", onNew);
    return () => {
      socket.off("notification:new", onNew);
    };
  }, [isAuthenticated, queryClient]);
}
