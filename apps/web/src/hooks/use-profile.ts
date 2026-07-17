"use client";

/** Personal profile: current-user read/update, password, connected accounts, export/delete, avatar upload. */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  ConnectedAccount,
  CurrentUser,
  OAuthProvider,
  SignedUploadParams,
  UpdateProfileInput,
  UserStats,
} from "@flowboard/shared";
import { api } from "@/lib/api";
import { useAuthStore } from "@/stores/auth-store";

export function useMe() {
  return useQuery({
    queryKey: ["me"],
    queryFn: async () => {
      const { data } = await api.get<{ user: CurrentUser; stats: UserStats }>("/users/me");
      return data;
    },
  });
}

export function useUpdateProfile() {
  const setUser = useAuthStore((state) => state.setUser);
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: UpdateProfileInput) => {
      const { data } = await api.patch<{ user: CurrentUser }>("/users/me", input);
      return data.user;
    },
    onSuccess: (user) => {
      setUser(user);
      void queryClient.invalidateQueries({ queryKey: ["me"] });
    },
  });
}

export function useChangePassword() {
  return useMutation({
    mutationFn: async (input: { currentPassword?: string; newPassword: string }) => {
      await api.patch("/users/me/password", input);
    },
  });
}

export function useConnectedAccounts() {
  return useQuery({
    queryKey: ["connected-accounts"],
    queryFn: async () => {
      const { data } = await api.get<{ accounts: ConnectedAccount[] }>("/users/me/oauth");
      return data.accounts;
    },
  });
}

export function useUnlinkAccount() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (provider: OAuthProvider) => {
      await api.delete(`/users/me/oauth/${provider.toLowerCase()}`);
    },
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["connected-accounts"] }),
  });
}

export function useDeleteAccount() {
  return useMutation({
    mutationFn: async (password?: string) => {
      await api.delete("/users/me", { data: { password } });
    },
  });
}

/** Bearer-authenticated download — a plain navigation wouldn't carry the auth header. */
export async function downloadDataExport(): Promise<void> {
  const { data } = await api.get("/users/me/export", { responseType: "blob" });
  const url = URL.createObjectURL(data as Blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "flowboard-export.json";
  a.click();
  URL.revokeObjectURL(url);
}

export async function signAvatarUpload(): Promise<SignedUploadParams> {
  const { data } = await api.post<{ upload: SignedUploadParams }>("/users/me/avatar/sign");
  return data.upload;
}
