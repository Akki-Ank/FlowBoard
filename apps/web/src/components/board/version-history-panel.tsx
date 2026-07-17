"use client";

import { History, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { UserAvatar } from "@/components/ui/avatar";
import { timeAgo } from "@/lib/utils";
import { useBoardVersions, useCreateBoardVersion, useRestoreBoardVersion } from "@/hooks/use-boards";
import { useBoardStore } from "@/stores/board-store";

export function VersionHistoryPanel({
  boardId,
  open,
  onOpenChange,
}: {
  boardId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { data: versions = [], isLoading } = useBoardVersions(boardId);
  const createVersion = useCreateBoardVersion(boardId);
  const restoreVersion = useRestoreBoardVersion(boardId);
  const hydrate = useBoardStore((state) => state.hydrate);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <History className="size-4" /> Version history
          </DialogTitle>
        </DialogHeader>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => createVersion.mutate(undefined)}
          disabled={createVersion.isPending}
        >
          Save current state as a version
        </Button>
        <ScrollArea className="max-h-96">
          <div className="flex flex-col gap-1">
            {isLoading ? <p className="py-6 text-center text-sm text-muted-foreground">Loading…</p> : null}
            {!isLoading && versions.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">No saved versions yet.</p>
            ) : null}
            {versions.map((version) => (
              <div key={version.id} className="flex items-center justify-between gap-2 rounded-lg px-2 py-2 hover:bg-muted/60">
                <div className="flex items-center gap-2">
                  {version.createdBy ? <UserAvatar user={version.createdBy} className="size-7" /> : null}
                  <div>
                    <p className="text-sm font-medium">{version.label || "Autosave"}</p>
                    <p className="text-xs text-muted-foreground">
                      {version.objectCount} objects · {timeAgo(version.createdAt)}
                    </p>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  title="Restore this version"
                  disabled={restoreVersion.isPending}
                  onClick={() => {
                    restoreVersion.mutate(version.id, {
                      onSuccess: (objects) => {
                        hydrate(boardId, objects);
                        onOpenChange(false);
                      },
                    });
                  }}
                >
                  <RotateCcw className="size-4" />
                </Button>
              </div>
            ))}
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
