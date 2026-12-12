"use client";

/**
 * OAuth landing target. The API has already set the refresh cookie and
 * redirected here with `?to=` — we silently refresh to hydrate the access
 * token + user, then continue to the original destination.
 */
import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2, XCircle } from "lucide-react";
import { AuthShell } from "@/components/auth/auth-shell";
import { refreshSession } from "@/services/api";

function CallbackContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const attempted = useRef(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (attempted.current) return;
    attempted.current = true;
    void refreshSession().then((token) => {
      const destination = searchParams.get("to") ?? "/dashboard";
      if (token) router.replace(destination);
      else setFailed(true);
    });
  }, [router, searchParams]);

  return (
    <AuthShell title="Signing you in">
      <div className="flex flex-col items-center gap-3 py-4 text-center">
        {failed ? (
          <>
            <XCircle className="size-10 text-destructive" />
            <p className="text-sm text-muted-foreground">
              We couldn&rsquo;t complete sign-in. Please try again.
            </p>
            <a href="/login" className="text-sm font-medium text-primary hover:underline">
              Back to sign in
            </a>
          </>
        ) : (
          <>
            <Loader2 className="size-10 animate-spin text-primary" />
            <p className="text-sm text-muted-foreground">Just a moment…</p>
          </>
        )}
      </div>
    </AuthShell>
  );
}

export default function AuthCallbackPage() {
  return (
    <Suspense fallback={null}>
      <CallbackContent />
    </Suspense>
  );
}
