import type { CommentInfo } from "@flowboard/shared";
import { api } from "./client";

export const commentsApi = {
  async list(boardId: string): Promise<CommentInfo[]> {
    const { data } = await api.get<{ comments: CommentInfo[] }>(`/boards/${boardId}/comments`);
    return data.comments;
  },

  async create(
    boardId: string,
    input: { body: string; objectId?: string | null; x?: number | null; y?: number | null },
  ): Promise<CommentInfo> {
    const { data } = await api.post<{ comment: CommentInfo }>(`/boards/${boardId}/comments`, input);
    return data.comment;
  },

  async reply(boardId: string, commentId: string, body: string): Promise<CommentInfo> {
    const { data } = await api.post<{ comment: CommentInfo }>(
      `/boards/${boardId}/comments/${commentId}/replies`,
      { body },
    );
    return data.comment;
  },

  async setResolved(boardId: string, commentId: string, resolved: boolean): Promise<void> {
    await api.post(
      `/boards/${boardId}/comments/${commentId}/${resolved ? "resolve" : "unresolve"}`,
    );
  },

  async remove(boardId: string, commentId: string): Promise<void> {
    await api.delete(`/boards/${boardId}/comments/${commentId}`);
  },
};
