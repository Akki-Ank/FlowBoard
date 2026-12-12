"use client";

/**
 * Workspace data hooks with optimistic flag toggles and invite helpers.
 */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { CreateWorkspaceInput, WorkspaceSummary } from "@flowboard/shared";
import {
  workspacesApi,
  type WorkspaceFilter,
  type WorkspaceToggleField,
} from "@/services/api";

export type { WorkspaceFilter };

const workspacesKey = (filter: WorkspaceFilter) => ["workspaces", filter] as const;

export function useWorkspaces(filter: WorkspaceFilter) {
  return useQuery({
    queryKey: workspacesKey(filter),
    queryFn: () => workspacesApi.list(filter),
  });
}

export function useCreateWorkspace() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateWorkspaceInput) => workspacesApi.create(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["workspaces", "active"] });
    },
  });
}

export function useJoinWorkspace() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (code: string) => workspacesApi.joinByCode(code),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["workspaces", "active"] });
    },
  });
}

function useToggleFlag(field: WorkspaceToggleField) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (workspaceId: string) => workspacesApi.toggleFlag(workspaceId, field),
    onMutate: async (workspaceId: string) => {
      await queryClient.cancelQueries({ queryKey: ["workspaces"] });
      const previous = queryClient.getQueriesData<WorkspaceSummary[]>({ queryKey: ["workspaces"] });
      const flagKey = field === "pin" ? "pinned" : field === "favorite" ? "favorited" : "archived";
      previous.forEach(([key, list]) => {
        if (!list) return;
        queryClient.setQueryData<WorkspaceSummary[]>(
          key,
          list.map((workspace) =>
            workspace.id === workspaceId ? { ...workspace, [flagKey]: !workspace[flagKey] } : workspace,
          ),
        );
      });
      return { previous };
    },
    onError: (_err, _vars, context) => {
      context?.previous.forEach(([key, list]) => queryClient.setQueryData(key, list));
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ["workspaces"] });
    },
  });
}

export const useTogglePin = () => useToggleFlag("pin");
export const useToggleFavorite = () => useToggleFlag("favorite");
export const useToggleArchive = () => useToggleFlag("archive");

export function useRestoreWorkspace() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (workspaceId: string) => workspacesApi.restore(workspaceId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["workspaces"] });
    },
  });
}

export function useDeleteWorkspacePermanently() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (workspaceId: string) => workspacesApi.deletePermanently(workspaceId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["workspaces", "trash"] });
    },
  });
}

export function useTrashWorkspace() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (workspaceId: string) => workspacesApi.trash(workspaceId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["workspaces"] });
    },
  });
}

export function useInvitePreview(token: string) {
  return useQuery({
    queryKey: ["invite", token],
    queryFn: () => workspacesApi.previewInvite(token),
    retry: false,
  });
}

export function useAcceptInvite() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (token: string) => workspacesApi.acceptInvite(token),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["workspaces", "active"] });
    },
  });
}
