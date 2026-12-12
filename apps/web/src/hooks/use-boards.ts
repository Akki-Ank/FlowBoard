"use client";

/** Board data hooks — workspace-scoped list/create, board detail, mutations, versions. */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { CreateBoardInput } from "@flowboard/shared";
import { boardsApi } from "@/services/api";

export function useWorkspaceBoards(workspaceId: string, filter: "active" | "trash" = "active") {
  return useQuery({
    queryKey: ["boards", workspaceId, filter],
    queryFn: () => boardsApi.listByWorkspace(workspaceId, filter),
    enabled: Boolean(workspaceId),
  });
}

export function useCreateBoard(workspaceId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateBoardInput) => boardsApi.create(workspaceId, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["boards", workspaceId] });
    },
  });
}

export function useDuplicateBoard(workspaceId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (boardId: string) => boardsApi.duplicate(boardId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["boards", workspaceId] });
    },
  });
}

export function useTrashBoard(workspaceId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (boardId: string) => boardsApi.trash(boardId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["boards", workspaceId] });
    },
  });
}

export function useBoard(boardId: string) {
  return useQuery({
    queryKey: ["board", boardId],
    queryFn: () => boardsApi.get(boardId),
    enabled: Boolean(boardId),
  });
}

export function useRenameBoard(boardId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (title: string) => boardsApi.rename(boardId, title),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["board", boardId] });
    },
  });
}

export function useBoardVersions(boardId: string) {
  return useQuery({
    queryKey: ["board-versions", boardId],
    queryFn: () => boardsApi.listVersions(boardId),
    enabled: Boolean(boardId),
  });
}

export function useCreateBoardVersion(boardId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (label?: string) => boardsApi.createVersion(boardId, label),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["board-versions", boardId] }),
  });
}

export function useRestoreBoardVersion(boardId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (versionId: string) => boardsApi.restoreVersion(boardId, versionId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["board-versions", boardId] });
    },
  });
}
