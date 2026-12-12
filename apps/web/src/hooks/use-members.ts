"use client";

/** Workspace membership hooks: list, role changes, removal, ownership transfer. */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Role } from "@flowboard/shared";
import { membersApi } from "@/services/api";

export function useMembers(workspaceId: string) {
  return useQuery({
    queryKey: ["members", workspaceId],
    queryFn: () => membersApi.list(workspaceId),
    enabled: Boolean(workspaceId),
  });
}

export function useChangeRole(workspaceId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ userId, role }: { userId: string; role: Role }) =>
      membersApi.changeRole(workspaceId, userId, role),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["members", workspaceId] });
    },
  });
}

export function useRemoveMember(workspaceId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (userId: string) => membersApi.remove(workspaceId, userId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["members", workspaceId] });
    },
  });
}

export function useTransferOwnership(workspaceId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (userId: string) => membersApi.transferOwnership(workspaceId, userId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["members", workspaceId] });
      void queryClient.invalidateQueries({ queryKey: ["workspace", workspaceId] });
    },
  });
}
