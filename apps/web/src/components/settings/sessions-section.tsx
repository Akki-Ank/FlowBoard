"use client";

import { Laptop } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useRevokeOtherSessions, useRevokeSession, useSessions } from "@/hooks/use-sessions";
import { timeAgo } from "@/utils";

export function SessionsSection() {
  const { data: sessions = [] } = useSessions();
  const revokeSession = useRevokeSession();
  const revokeOthers = useRevokeOtherSessions();

  return (
    <div className="rounded-2xl border bg-card p-5">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="font-medium">Active sessions</h3>
        {sessions.length > 1 ? (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => revokeOthers.mutate()}
            loading={revokeOthers.isPending}
          >
            Log out other sessions
          </Button>
        ) : null}
      </div>
      <div className="space-y-2">
        {sessions.map((session) => (
          <div
            key={session.id}
            className="flex items-center justify-between gap-2 rounded-xl border p-3"
          >
            <div className="flex items-center gap-3">
              <Laptop className="size-4 text-muted-foreground" />
              <div>
                <p className="text-sm font-medium">
                  {session.userAgent?.slice(0, 60) ?? "Unknown device"}
                  {session.current ? (
                    <span className="ml-2 text-xs text-primary">This device</span>
                  ) : null}
                </p>
                <p className="text-xs text-muted-foreground">
                  {session.ip ?? "Unknown IP"} · last used {timeAgo(session.lastUsedAt)}
                </p>
              </div>
            </div>
            {!session.current ? (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => revokeSession.mutate(session.id)}
                loading={revokeSession.isPending}
              >
                Revoke
              </Button>
            ) : null}
          </div>
        ))}
      </div>
    </div>
  );
}
