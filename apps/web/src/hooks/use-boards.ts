"use client";

/** Board data hooks — workspace-scoped list/create, board detail reads. */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { BoardDetail, BoardObject, BoardSummary, BoardVersionInfo, CreateBoardInput } from "@flowboard/shared";
import { api } from "@/lib/api";

export function useWorkspaceBoards(workspaceId: string, filter: "active" | "trash" = "active") {
  return useQuery({
    queryKey: ["boards", workspaceId, filter],
    queryFn: async () => {
      const { data } = await api.get<{ boards: BoardSummary[] }>(`/workspaces/${workspaceId}/boards`, {
        params: { filter },
      });
      return data.boards;
    },
    enabled: Boolean(workspaceId),
  });
}

export function useCreateBoard(workspaceId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: CreateBoardInput) => {
      const { data } = await api.post<{ board: BoardSummary }>(`/workspaces/${workspaceId}/boards`, input);
      return data.board;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["boards", workspaceId] });
    },
  });
}

export function useBoard(boardId: string) {
  return useQuery({
    queryKey: ["board", boardId],
    queryFn: async () => {
      const { data } = await api.get<{ board: BoardDetail }>(`/boards/${boardId}`);
      return data.board;
    },
    enabled: Boolean(boardId),
  });
}

export function useRenameBoard(boardId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (title: string) => {
      const { data } = await api.patch<{ board: BoardDetail }>(`/boards/${boardId}`, { title });
      return data.board;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["board", boardId] });
    },
  });
}

export function useBoardVersions(boardId: string) {
  return useQuery({
    queryKey: ["board-versions", boardId],
    queryFn: async () => {
      const { data } = await api.get<{ versions: BoardVersionInfo[] }>(`/boards/${boardId}/versions`);
      return data.versions;
    },
    enabled: Boolean(boardId),
  });
}

export function useCreateBoardVersion(boardId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (label?: string) => {
      await api.post(`/boards/${boardId}/versions`, { label });
    },
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["board-versions", boardId] }),
  });
}

export function useRestoreBoardVersion(boardId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (versionId: string) => {
      const { data } = await api.post<{ objects: BoardObject[] }>(`/boards/${boardId}/versions/${versionId}/restore`);
      return data.objects;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["board-versions", boardId] });
    },
  });
}
