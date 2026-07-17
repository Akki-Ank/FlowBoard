"use client";

import { use, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Loader2 } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import type { InvitePreview } from "@flowboard/shared";
import { AuthShell } from "@/components/auth/auth-shell";
import { Button } from "@/components/ui/button";
import { api, apiErrorMessage } from "@/lib/api";
import { useAuthStore } from "@/stores/auth-store";

export default function InvitePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const router = useRouter();
  const status = useAuthStore((state) => state.status);
  const [accepting, setAccepting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { data: preview, isLoading, isError } = useQuery({
    queryKey: ["invite", token],
    queryFn: async () => {
      const { data } = await api.get<InvitePreview>(`/workspaces/invite/${token}`);
      return data;
    },
    retry: false,
  });

  useEffect(() => {
    if (status === "guest") {
      router.replace(`/login?redirect=${encodeURIComponent(`/invite/${token}`)}`);
    }
  }, [status, router, token]);

  const accept = async (): Promise<void> => {
    setAccepting(true);
    setError(null);
    try {
      const { data } = await api.post<{ workspace: { id: string } }>(`/workspaces/invite/${token}/accept`);
      router.push(`/w/${data.workspace.id}`);
    } catch (err) {
      setError(apiErrorMessage(err));
      setAccepting(false);
    }
  };

  if (status !== "authenticated") return null;

  return (
    <AuthShell title="You're invited">
      <div className="flex flex-col items-center gap-4 py-2 text-center">
        {isLoading ? (
          <Loader2 className="size-8 animate-spin text-muted-foreground" />
        ) : isError || !preview ? (
          <>
            <AlertTriangle className="size-8 text-destructive" />
            <p className="text-sm text-muted-foreground">This invite link is invalid or has been rotated.</p>
          </>
        ) : (
          <>
            <span
              className="flex size-14 items-center justify-center rounded-2xl text-3xl"
              style={{ backgroundColor: `${preview.themeColor}22` }}
            >
              {preview.icon}
            </span>
            <div>
              <h2 className="font-display text-lg font-semibold">{preview.name}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{preview.memberCount} members</p>
            </div>
            {preview.alreadyMember ? (
              <Button onClick={() => router.push(`/w/${preview.workspaceId}`)}>
                You&rsquo;re already a member — open workspace
              </Button>
            ) : (
              <Button variant="aurora" loading={accepting} onClick={accept}>
                Join workspace
              </Button>
            )}
            {error ? <p className="text-sm text-destructive">{error}</p> : null}
          </>
        )}
      </div>
    </AuthShell>
  );
}
