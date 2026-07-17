"use client";

/** Single-workspace detail, update, and activity feed hooks. */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ActivityEntry, Paginated, UpdateWorkspaceInput, WorkspaceDetail } from "@flowboard/shared";
import { api } from "@/lib/api";

export function useWorkspace(workspaceId: string) {
  return useQuery({
    queryKey: ["workspace", workspaceId],
    queryFn: async () => {
      const { data } = await api.get<{ workspace: WorkspaceDetail }>(`/workspaces/${workspaceId}`);
      return data.workspace;
    },
    enabled: Boolean(workspaceId),
    retry: false,
  });
}

export function useUpdateWorkspace(workspaceId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: UpdateWorkspaceInput) => {
      const { data } = await api.patch<{ workspace: WorkspaceDetail }>(`/workspaces/${workspaceId}`, input);
      return data.workspace;
    },
    onSuccess: (workspace) => {
      queryClient.setQueryData(["workspace", workspaceId], workspace);
      void queryClient.invalidateQueries({ queryKey: ["workspaces"] });
    },
  });
}

export function useRotateJoinCode(workspaceId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const { data } = await api.post<{ joinCode: string; inviteToken: string }>(
        `/workspaces/${workspaceId}/join-code/rotate`,
      );
      return data;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["workspace", workspaceId] });
    },
  });
}

export function useWorkspaceActivity(workspaceId: string) {
  return useQuery({
    queryKey: ["activity", workspaceId],
    queryFn: async () => {
      const { data } = await api.get<Paginated<ActivityEntry>>(`/workspaces/${workspaceId}/activity`, {
        params: { limit: 30 },
      });
      return data.items;
    },
    enabled: Boolean(workspaceId),
  });
}
