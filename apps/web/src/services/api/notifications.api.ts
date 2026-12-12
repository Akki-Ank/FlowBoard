import type { NotificationInfo, Paginated } from "@flowboard/shared";
import { api } from "./client";

export const notificationsApi = {
  async unreadCount(): Promise<number> {
    const { data } = await api.get<{ count: number }>("/notifications/unread-count");
    return data.count;
  },

  async list(unreadOnly = false): Promise<NotificationInfo[]> {
    const { data } = await api.get<Paginated<NotificationInfo>>("/notifications", {
      params: { unread: unreadOnly, limit: 30 },
    });
    return data.items;
  },

  async markRead(id: string): Promise<void> {
    await api.post(`/notifications/${id}/read`);
  },

  async markAllRead(): Promise<void> {
    await api.post("/notifications/read-all");
  },
};
