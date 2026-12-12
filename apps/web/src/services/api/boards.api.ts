import type {
  BoardDetail,
  BoardObject,
  BoardSummary,
  BoardVersionInfo,
  CreateBoardInput,
} from "@flowboard/shared";
import { api } from "./client";

export const boardsApi = {
  async listByWorkspace(
    workspaceId: string,
    filter: "active" | "trash" = "active",
  ): Promise<BoardSummary[]> {
    const { data } = await api.get<{ boards: BoardSummary[] }>(
      `/workspaces/${workspaceId}/boards`,
      { params: { filter } },
    );
    return data.boards;
  },

  async create(workspaceId: string, input: CreateBoardInput): Promise<BoardSummary> {
    const { data } = await api.post<{ board: BoardSummary }>(
      `/workspaces/${workspaceId}/boards`,
      input,
    );
    return data.board;
  },

  async get(boardId: string): Promise<BoardDetail> {
    const { data } = await api.get<{ board: BoardDetail }>(`/boards/${boardId}`);
    return data.board;
  },

  async getObjects(boardId: string): Promise<BoardObject[]> {
    const { data } = await api.get<{ objects: BoardObject[] }>(`/boards/${boardId}/objects`);
    return data.objects;
  },

  async rename(boardId: string, title: string): Promise<BoardDetail> {
    const { data } = await api.patch<{ board: BoardDetail }>(`/boards/${boardId}`, { title });
    return data.board;
  },

  async duplicate(boardId: string): Promise<BoardSummary> {
    const { data } = await api.post<{ board: BoardSummary }>(`/boards/${boardId}/duplicate`);
    return data.board;
  },

  async trash(boardId: string): Promise<void> {
    await api.delete(`/boards/${boardId}`);
  },

  async listVersions(boardId: string): Promise<BoardVersionInfo[]> {
    const { data } = await api.get<{ versions: BoardVersionInfo[] }>(
      `/boards/${boardId}/versions`,
    );
    return data.versions;
  },

  async createVersion(boardId: string, label?: string): Promise<void> {
    await api.post(`/boards/${boardId}/versions`, { label });
  },

  async restoreVersion(boardId: string, versionId: string): Promise<BoardObject[]> {
    const { data } = await api.post<{ objects: BoardObject[] }>(
      `/boards/${boardId}/versions/${versionId}/restore`,
    );
    return data.objects;
  },

  async exportJson(boardId: string): Promise<unknown> {
    const { data } = await api.get(`/boards/${boardId}/export`);
    return data;
  },
};
