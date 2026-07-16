"use client";

/** Notification inbox: paginated list, unread count, read/mark-all, live push via socket. */
import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { NotificationInfo, Paginated } from "@flowboard/shared";
import { api } from "@/lib/api";
import { getSocket } from "@/lib/socket";
import { useAuthStore } from "@/stores/auth-store";

export function useUnreadCount() {
  const isAuthenticated = useAuthStore((state) => state.status === "authenticated");
  return useQuery({
    queryKey: ["notifications", "unread-count"],
    queryFn: async () => {
      const { data } = await api.get<{ count: number }>("/notifications/unread-count");
      return data.count;
    },
    enabled: isAuthenticated,
    refetchInterval: 60_000,
  });
}

export function useNotifications(unreadOnly = false) {
  return useQuery({
    queryKey: ["notifications", "list", unreadOnly],
    queryFn: async () => {
      const { data } = await api.get<Paginated<NotificationInfo>>("/notifications", {
        params: { unread: unreadOnly, limit: 30 },
      });
      return data.items;
    },
  });
}

export function useMarkNotificationRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await api.post(`/notifications/${id}/read`);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
  });
}

export function useMarkAllNotificationsRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      await api.post("/notifications/read-all");
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
  });
}

/** Subscribes to live `notification:new` pushes and keeps the query cache fresh. */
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
