"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import type { BoardTemplate } from "@flowboard/shared";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { apiErrorMessage } from "@/lib/api";
import { useCreateBoard } from "@/hooks/use-boards";

const TEMPLATES: { id: BoardTemplate; label: string; emoji: string }[] = [
  { id: "blank", label: "Blank", emoji: "⬜" },
  { id: "brainstorm", label: "Brainstorm", emoji: "💡" },
  { id: "retro", label: "Retro", emoji: "🌤" },
  { id: "flowchart", label: "Flowchart", emoji: "🔀" },
  { id: "kanban", label: "Kanban", emoji: "📋" },
  { id: "mindmap", label: "Mind map", emoji: "🧠" },
];

export function CreateBoardDialog({
  workspaceId,
  open,
  onOpenChange,
}: {
  workspaceId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const createBoard = useCreateBoard(workspaceId);
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [template, setTemplate] = useState<BoardTemplate>("blank");
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async (event: React.FormEvent): Promise<void> => {
    event.preventDefault();
    setError(null);
    try {
      const board = await createBoard.mutateAsync({ title: title.trim() || "Untitled board", template });
      onOpenChange(false);
      setTitle("");
      setTemplate("blank");
      toast.success(`${board.title} created`);
      router.push(`/b/${board.id}`);
    } catch (err) {
      setError(apiErrorMessage(err));
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New board</DialogTitle>
          <DialogDescription>Pick a starting point — you can change everything later.</DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} noValidate className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="board-title">Title</Label>
            <Input
              id="board-title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Untitled board"
            />
          </div>

          <div className="space-y-1.5">
            <Label>Template</Label>
            <div className="grid grid-cols-3 gap-2">
              {TEMPLATES.map((option) => (
                <button
                  type="button"
                  key={option.id}
                  onClick={() => setTemplate(option.id)}
                  aria-pressed={template === option.id}
                  className={cn(
                    "flex flex-col items-center gap-1.5 rounded-xl border p-3 text-xs font-medium transition-colors hover:bg-muted",
                    template === option.id && "border-primary bg-accent",
                  )}
                >
                  <span className="text-xl">{option.emoji}</span>
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          {error ? <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p> : null}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="aurora" loading={createBoard.isPending}>
              Create board
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
