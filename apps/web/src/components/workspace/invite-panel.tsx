"use client";

import { useState } from "react";
import { Check, Copy, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import type { WorkspaceDetail } from "@flowboard/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useRotateJoinCode } from "@/hooks/use-workspace";

export function InvitePanel({ workspace }: { workspace: WorkspaceDetail }) {
  const rotate = useRotateJoinCode(workspace.id);
  const [copied, setCopied] = useState<"code" | "link" | null>(null);

  const inviteUrl =
    typeof window !== "undefined" && workspace.inviteToken
      ? `${window.location.origin}/invite/${workspace.inviteToken}`
      : "";

  const copy = async (value: string, which: "code" | "link"): Promise<void> => {
    await navigator.clipboard.writeText(value);
    setCopied(which);
    setTimeout(() => setCopied(null), 1500);
  };

  if (!workspace.joinCode) return null;

  return (
    <div className="rounded-2xl border bg-card p-5">
      <h3 className="font-medium">Invite people</h3>
      <p className="mt-1 text-sm text-muted-foreground">Share a join code or link — new members join as editors.</p>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label>Join code</Label>
          <div className="flex gap-2">
            <Input readOnly value={workspace.joinCode} className="font-mono tracking-widest" />
            <Button variant="outline" size="icon" onClick={() => copy(workspace.joinCode as string, "code")}>
              {copied === "code" ? <Check className="size-4" /> : <Copy className="size-4" />}
            </Button>
          </div>
        </div>
        <div className="space-y-1.5">
          <Label>Invite link</Label>
          <div className="flex gap-2">
            <Input readOnly value={inviteUrl} className="text-xs" />
            <Button variant="outline" size="icon" onClick={() => copy(inviteUrl, "link")}>
              {copied === "link" ? <Check className="size-4" /> : <Copy className="size-4" />}
            </Button>
          </div>
        </div>
      </div>

      <Button
        variant="ghost"
        size="sm"
        className="mt-3 text-muted-foreground"
        loading={rotate.isPending}
        onClick={() =>
          rotate.mutate(undefined, {
            onSuccess: () => toast.success("Join code and invite link rotated — old ones no longer work"),
          })
        }
      >
        <RefreshCw className="size-3.5" />
        Rotate code &amp; link
      </Button>
    </div>
  );
}
