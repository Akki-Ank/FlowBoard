import type { ChatAttachment, ChatMessageInfo, Paginated } from "@flowboard/shared";
import { api } from "./client";

export const chatApi = {
  async list(
    workspaceId: string,
    params: { parentId?: string | null; cursor?: string; limit?: number },
  ): Promise<Paginated<ChatMessageInfo>> {
    const { data } = await api.get<Paginated<ChatMessageInfo>>(
      `/workspaces/${workspaceId}/messages`,
      {
        params: {
          parentId: params.parentId ?? undefined,
          cursor: params.cursor,
          limit: params.limit ?? 30,
        },
      },
    );
    return data;
  },

  async send(
    workspaceId: string,
    input: {
      body: string;
      parentId?: string | null;
      mentions?: string[];
      attachments?: ChatAttachment[];
    },
  ): Promise<void> {
    await api.post(`/workspaces/${workspaceId}/messages`, input);
  },

  async edit(workspaceId: string, messageId: string, body: string): Promise<void> {
    await api.patch(`/workspaces/${workspaceId}/messages/${messageId}`, { body });
  },

  async remove(workspaceId: string, messageId: string): Promise<void> {
    await api.delete(`/workspaces/${workspaceId}/messages/${messageId}`);
  },

  async togglePin(workspaceId: string, messageId: string, pinned: boolean): Promise<void> {
    await api.post(
      `/workspaces/${workspaceId}/messages/${messageId}/${pinned ? "unpin" : "pin"}`,
    );
  },

  async toggleReaction(workspaceId: string, messageId: string, emoji: string): Promise<void> {
    await api.post(`/workspaces/${workspaceId}/messages/${messageId}/reactions`, { emoji });
  },
};
