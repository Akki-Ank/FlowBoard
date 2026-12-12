"use client";

/** Personal profile, security, connected accounts, export, and account deletion hooks. */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { OAuthProvider, UpdateProfileInput } from "@flowboard/shared";
import { usersApi } from "@/services/api";
import { useAuthStore } from "@/stores/auth-store";

export function useMe() {
  return useQuery({
    queryKey: ["me"],
    queryFn: () => usersApi.getMe(),
  });
}

export function useUpdateProfile() {
  const setUser = useAuthStore((state) => state.setUser);
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateProfileInput) => usersApi.updateProfile(input),
    onSuccess: (user) => {
      setUser(user);
      void queryClient.invalidateQueries({ queryKey: ["me"] });
    },
  });
}

export function useChangePassword() {
  return useMutation({
    mutationFn: (input: { currentPassword?: string; newPassword: string }) =>
      usersApi.changePassword(input),
  });
}

export function useConnectedAccounts() {
  return useQuery({
    queryKey: ["connected-accounts"],
    queryFn: () => usersApi.listConnectedAccounts(),
  });
}

export function useUnlinkAccount() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (provider: OAuthProvider) => usersApi.unlinkAccount(provider),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["connected-accounts"] }),
  });
}

export function useDeleteAccount() {
  return useMutation({
    mutationFn: (password?: string) => usersApi.deleteAccount(password),
  });
}
