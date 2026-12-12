"use client";

/** Single-workspace detail, update, invite rotation, and activity feed hooks. */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { UpdateWorkspaceInput } from "@flowboard/shared";
import { workspacesApi } from "@/services/api";

export function useWorkspace(workspaceId: string) {
  return useQuery({
    queryKey: ["workspace", workspaceId],
    queryFn: () => workspacesApi.get(workspaceId),
    enabled: Boolean(workspaceId),
    retry: false,
  });
}

export function useUpdateWorkspace(workspaceId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateWorkspaceInput) => workspacesApi.update(workspaceId, input),
    onSuccess: (workspace) => {
      queryClient.setQueryData(["workspace", workspaceId], workspace);
      void queryClient.invalidateQueries({ queryKey: ["workspaces"] });
    },
  });
}

export function useRotateJoinCode(workspaceId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => workspacesApi.rotateJoinCode(workspaceId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["workspace", workspaceId] });
    },
  });
}

export function useWorkspaceActivity(workspaceId: string) {
  return useQuery({
    queryKey: ["activity", workspaceId],
    queryFn: () => workspacesApi.getActivity(workspaceId, 30),
    enabled: Boolean(workspaceId),
  });
}
