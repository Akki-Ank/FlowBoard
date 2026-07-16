"use client";

/**
 * Auth flows beyond login/register/logout: verification, password reset,
 * and guards that redirect based on session status once it has settled.
 */
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import type {
  ForgotPasswordInput,
  ResetPasswordInput,
} from "@flowboard/shared";
import { api } from "@/lib/api";
import { useAuthStore } from "@/stores/auth-store";

export function useForgotPassword() {
  return useMutation({
    mutationFn: async (input: ForgotPasswordInput) => {
      await api.post("/auth/forgot-password", input);
    },
  });
}

export function useResetPassword() {
  return useMutation({
    mutationFn: async (input: ResetPasswordInput) => {
      await api.post("/auth/reset-password", input);
    },
  });
}

export function useVerifyEmail() {
  return useMutation({
    mutationFn: async (token: string) => {
      await api.post("/auth/verify-email", { token });
    },
  });
}

export function useResendVerification() {
  return useMutation({
    mutationFn: async () => {
      await api.post("/auth/resend-verification");
    },
  });
}

/** Bounces an already-authenticated visitor away from guest-only pages (login, register…). */
export function useGuestOnly(redirectTo = "/dashboard"): { status: string } {
  const status = useAuthStore((state) => state.status);
  const router = useRouter();

  useEffect(() => {
    if (status === "authenticated") router.replace(redirectTo);
  }, [status, router, redirectTo]);

  return { status };
}

/** Bounces a signed-out visitor to login, preserving where they were headed. */
export function useRequireAuth(): { status: string } {
  const status = useAuthStore((state) => state.status);
  const router = useRouter();

  useEffect(() => {
    if (status === "guest") {
      const redirect = typeof window !== "undefined" ? window.location.pathname : "/dashboard";
      router.replace(`/login?redirect=${encodeURIComponent(redirect)}`);
    }
  }, [status, router]);

  return { status };
}
