"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import { AuthShell } from "@/components/auth/auth-shell";
import { Button } from "@/components/ui/button";
import { apiErrorMessage } from "@/services/api";
import { useVerifyEmail } from "@/hooks/use-auth-flows";
import { useAuthStore } from "@/stores/auth-store";

type State = "verifying" | "success" | "error";

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const verifyEmail = useVerifyEmail();
  const setUser = useAuthStore((store) => store.setUser);
  const user = useAuthStore((store) => store.user);
  // No token is knowable at first render (from the URL) — start in "error"
  // directly rather than flipping to it from an effect.
  const [state, setState] = useState<State>(token ? "verifying" : "error");
  const [message, setMessage] = useState<string | null>(
    token ? null : "This verification link is missing its token.",
  );

  useEffect(() => {
    if (!token) return;
    verifyEmail.mutate(token, {
      onSuccess: () => {
        setState("success");
        if (user) setUser({ ...user, emailVerified: true });
      },
      onError: (error) => {
        setState("error");
        setMessage(apiErrorMessage(error));
      },
    });
    // Verification should fire exactly once per token, regardless of later renders.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  return (
    <AuthShell title="Email verification">
      <div className="flex flex-col items-center gap-3 py-4 text-center">
        {state === "verifying" ? (
          <>
            <Loader2 className="size-10 animate-spin text-primary" />
            <p className="text-sm text-muted-foreground">Verifying your email…</p>
          </>
        ) : null}
        {state === "success" ? (
          <>
            <CheckCircle2 className="size-10 text-[var(--aurora-c)]" />
            <p className="text-sm text-muted-foreground">Your email is verified. You&rsquo;re all set.</p>
            <Button asChild className="mt-2">
              <a href="/dashboard">Go to dashboard</a>
            </Button>
          </>
        ) : null}
        {state === "error" ? (
          <>
            <XCircle className="size-10 text-destructive" />
            <p className="text-sm text-muted-foreground">{message}</p>
          </>
        ) : null}
      </div>
    </AuthShell>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={null}>
      <VerifyEmailContent />
    </Suspense>
  );
}
