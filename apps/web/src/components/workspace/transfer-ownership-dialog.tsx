"use client";

import { useState } from "react";
import { toast } from "sonner";
import type { WorkspaceMemberInfo } from "@flowboard/shared";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { apiErrorMessage } from "@/services/api";
import { useTransferOwnership } from "@/hooks/use-members";

export function TransferOwnershipDialog({
  workspaceId,
  members,
  open,
  onOpenChange,
}: {
  workspaceId: string;
  members: WorkspaceMemberInfo[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const candidates = members.filter((m) => m.role !== "OWNER");
  const [selected, setSelected] = useState<string>(candidates[0]?.user.id ?? "");
  const [error, setError] = useState<string | null>(null);
  const transfer = useTransferOwnership(workspaceId);

  const onSubmit = async (): Promise<void> => {
    setError(null);
    try {
      await transfer.mutateAsync(selected);
      toast.success("Ownership transferred");
      onOpenChange(false);
    } catch (err) {
      setError(apiErrorMessage(err));
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Transfer ownership</DialogTitle>
          <DialogDescription>
            You&rsquo;ll become an admin. This can&rsquo;t be undone by you alone.
          </DialogDescription>
        </DialogHeader>
        {candidates.length === 0 ? (
          <p className="text-sm text-muted-foreground">Invite another member first — there&rsquo;s no one to transfer to yet.</p>
        ) : (
          <>
            <Select value={selected} onValueChange={setSelected}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {candidates.map((member) => (
                  <SelectItem key={member.user.id} value={member.user.id}>
                    {member.user.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {error ? <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p> : null}
          </>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            variant="destructive"
            loading={transfer.isPending}
            disabled={candidates.length === 0}
            onClick={onSubmit}
          >
            Transfer ownership
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
