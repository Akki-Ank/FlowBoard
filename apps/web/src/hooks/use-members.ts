"use client";

/** Workspace membership hooks: list, role changes, removal, ownership transfer. */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Role, WorkspaceMemberInfo } from "@flowboard/shared";
import { api } from "@/lib/api";

export function useMembers(workspaceId: string) {
  return useQuery({
    queryKey: ["members", workspaceId],
    queryFn: async () => {
      const { data } = await api.get<{ members: WorkspaceMemberInfo[] }>(`/workspaces/${workspaceId}/members`);
      return data.members;
    },
    enabled: Boolean(workspaceId),
  });
}

export function useChangeRole(workspaceId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ userId, role }: { userId: string; role: Role }) => {
      await api.patch(`/workspaces/${workspaceId}/members/${userId}`, { role });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["members", workspaceId] });
    },
  });
}

export function useRemoveMember(workspaceId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (userId: string) => {
      await api.delete(`/workspaces/${workspaceId}/members/${userId}`);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["members", workspaceId] });
    },
  });
}

export function useTransferOwnership(workspaceId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (userId: string) => {
      await api.post(`/workspaces/${workspaceId}/members/transfer-ownership`, { userId });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["members", workspaceId] });
      void queryClient.invalidateQueries({ queryKey: ["workspace", workspaceId] });
    },
  });
}
