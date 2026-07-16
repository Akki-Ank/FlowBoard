"use client";

/**
 * Session hooks: read the current session and perform auth mutations.
 */
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import type { AuthResponse, LoginInput, RegisterInput } from "@flowboard/shared";
import { api, API_URL } from "@/lib/api";
import { disconnectSocket } from "@/lib/socket";
import { useAuthStore } from "@/stores/auth-store";

export function useAuth() {
  const status = useAuthStore((state) => state.status);
  const user = useAuthStore((state) => state.user);
  return { status, user, isAuthenticated: status === "authenticated" };
}

export function useLogin() {
  const setSession = useAuthStore((state) => state.setSession);
  return useMutation({
    mutationFn: async (input: LoginInput) => {
      const { data } = await api.post<AuthResponse>("/auth/login", input);
      return data;
    },
    onSuccess: (data) => setSession(data.user, data.accessToken),
  });
}

export function useRegister() {
  const setSession = useAuthStore((state) => state.setSession);
  return useMutation({
    mutationFn: async (input: RegisterInput) => {
      const { data } = await api.post<AuthResponse>("/auth/register", input);
      return data;
    },
    onSuccess: (data) => setSession(data.user, data.accessToken),
  });
}

export function useLogout() {
  const clear = useAuthStore((state) => state.clear);
  const queryClient = useQueryClient();
  const router = useRouter();
  return useMutation({
    mutationFn: async () => {
      await api.post("/auth/logout");
    },
    onSettled: () => {
      disconnectSocket();
      clear();
      queryClient.clear();
      router.push("/login");
    },
  });
}

/** Kick off an OAuth flow by redirecting the whole window to the API. */
export function startOAuth(provider: "google" | "github", redirect = "/dashboard"): void {
  window.location.href = `${API_URL}/api/v1/auth/${provider}?redirect=${encodeURIComponent(redirect)}`;
}
