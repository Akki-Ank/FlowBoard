"use client";

/** Active login sessions: list + revoke one / revoke all others. */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { authApi } from "@/services/api";

export function useSessions() {
  return useQuery({
    queryKey: ["sessions"],
    queryFn: () => authApi.listSessions(),
  });
}

export function useRevokeSession() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (sessionId: string) => authApi.revokeSession(sessionId),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["sessions"] }),
  });
}

export function useRevokeOtherSessions() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => authApi.revokeOtherSessions(),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["sessions"] }),
  });
}
