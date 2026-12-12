"use client";

/**
 * Auth flows beyond login/register/logout: verification, password reset,
 * and route guards based on session status.
 */
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import type { ForgotPasswordInput, ResetPasswordInput } from "@flowboard/shared";
import { authApi } from "@/services/api";
import { useAuthStore } from "@/stores/auth-store";

export function useForgotPassword() {
  return useMutation({
    mutationFn: (input: ForgotPasswordInput) => authApi.forgotPassword(input),
  });
}

export function useResetPassword() {
  return useMutation({
    mutationFn: (input: ResetPasswordInput) => authApi.resetPassword(input),
  });
}

export function useVerifyEmail() {
  return useMutation({
    mutationFn: (token: string) => authApi.verifyEmail(token),
  });
}

export function useResendVerification() {
  return useMutation({
    mutationFn: () => authApi.resendVerification(),
  });
}

export function useGuestOnly(redirectTo = "/dashboard"): { status: string } {
  const status = useAuthStore((state) => state.status);
  const router = useRouter();

  useEffect(() => {
    if (status === "authenticated") router.replace(redirectTo);
  }, [status, router, redirectTo]);

  return { status };
}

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
