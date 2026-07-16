"use client";

/**
 * Workspace data hooks — TanStack Query wrapping the /workspaces REST API.
 * Mutations optimistically patch the cached list so pin/favorite/archive
 * toggles feel instant.
 */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { CreateWorkspaceInput, WorkspaceDetail, WorkspaceSummary } from "@flowboard/shared";
import { api } from "@/lib/api";

export type WorkspaceFilter = "active" | "archived" | "trash";

const workspacesKey = (filter: WorkspaceFilter) => ["workspaces", filter] as const;

export function useWorkspaces(filter: WorkspaceFilter) {
  return useQuery({
    queryKey: workspacesKey(filter),
    queryFn: async () => {
      const { data } = await api.get<{ workspaces: WorkspaceSummary[] }>("/workspaces", { params: { filter } });
      return data.workspaces;
    },
  });
}

export function useCreateWorkspace() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: CreateWorkspaceInput) => {
      const { data } = await api.post<{ workspace: WorkspaceDetail }>("/workspaces", input);
      return data.workspace;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["workspaces", "active"] });
    },
  });
}

export function useJoinWorkspace() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (code: string) => {
      const { data } = await api.post<{ workspace: WorkspaceDetail }>("/workspaces/join", { code });
      return data.workspace;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["workspaces", "active"] });
    },
  });
}

type ToggleField = "pin" | "favorite" | "archive";
const responseField: Record<ToggleField, string> = {
  pin: "pinned",
  favorite: "favorited",
  archive: "archived",
};

function useToggleFlag(field: ToggleField) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (workspaceId: string) => {
      const { data } = await api.post<Record<string, boolean>>(`/workspaces/${workspaceId}/${field}`);
      return data[responseField[field]] as boolean;
    },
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
    mutationFn: async (workspaceId: string) => {
      await api.post(`/workspaces/${workspaceId}/restore`);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["workspaces"] });
    },
  });
}

export function useDeleteWorkspacePermanently() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (workspaceId: string) => {
      await api.delete(`/workspaces/${workspaceId}/permanent`);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["workspaces", "trash"] });
    },
  });
}

export function useTrashWorkspace() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (workspaceId: string) => {
      await api.delete(`/workspaces/${workspaceId}`);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["workspaces"] });
    },
  });
}
