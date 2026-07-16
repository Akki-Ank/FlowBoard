"use client";

import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import {
  createWorkspaceSchema,
  WORKSPACE_THEME_COLORS,
  type BoardTemplate,
  type CreateWorkspaceInput,
} from "@flowboard/shared";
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
import { Textarea } from "@/components/ui/textarea";
import { api, apiErrorMessage } from "@/lib/api";
import { cn } from "@/lib/utils";
import { useCreateWorkspace } from "@/hooks/use-workspaces";
import { useQueryClient } from "@tanstack/react-query";

const EMOJI_CHOICES = ["🌊", "🚀", "🎨", "💡", "🧩", "📐", "🔮", "🌱", "⚡", "🛰️", "🧠", "🎯"];
const DEFAULT_EMOJI = EMOJI_CHOICES[0] ?? "🌊";
const DEFAULT_THEME_COLOR = WORKSPACE_THEME_COLORS[0] ?? "#6E62FF";

interface CreateWorkspaceDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Pre-selected board template — the new workspace's first board is seeded from it. */
  initialTemplate?: BoardTemplate | null;
}

export function CreateWorkspaceDialog({ open, onOpenChange, initialTemplate }: CreateWorkspaceDialogProps) {
  const createWorkspace = useCreateWorkspace();
  const queryClient = useQueryClient();
  const [icon, setIcon] = useState(DEFAULT_EMOJI);
  const [themeColor, setThemeColor] = useState<string>(DEFAULT_THEME_COLOR);
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreateWorkspaceInput>({
    resolver: zodResolver(createWorkspaceSchema),
    defaultValues: { icon: DEFAULT_EMOJI, themeColor: DEFAULT_THEME_COLOR, visibility: "PRIVATE" },
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      const workspace = await createWorkspace.mutateAsync({ ...values, icon, themeColor });
      if (initialTemplate) {
        await api.post(`/workspaces/${workspace.id}/boards`, { title: "Untitled board", template: initialTemplate });
        void queryClient.invalidateQueries({ queryKey: ["boards", workspace.id] });
        void queryClient.invalidateQueries({ queryKey: ["workspaces"] });
        toast.success(`${workspace.name} is ready with your first board`);
      } else {
        toast.success(`${workspace.name} is ready`);
      }
      onOpenChange(false);
      reset();
      setIcon(DEFAULT_EMOJI);
      setThemeColor(DEFAULT_THEME_COLOR);
    } catch (error) {
      setFormError(apiErrorMessage(error));
    }
  });

  useEffect(() => {
    if (open) reset({ icon: DEFAULT_EMOJI, themeColor: DEFAULT_THEME_COLOR, visibility: "PRIVATE" });
  }, [open, reset]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create a workspace</DialogTitle>
          <DialogDescription>
            {initialTemplate && initialTemplate !== "blank"
              ? `Give your team a home — we'll seed it with a ${initialTemplate} board.`
              : "Give your team a home for boards, chat, and files."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} noValidate className="space-y-4">
          <div className="flex items-center gap-3">
            <span
              className="flex size-12 shrink-0 items-center justify-center rounded-xl text-2xl"
              style={{ backgroundColor: `${themeColor}22` }}
            >
              {icon}
            </span>
            <div className="flex-1 space-y-1.5">
              <Label htmlFor="ws-name">Name</Label>
              <Input id="ws-name" placeholder="Design Studio" aria-invalid={Boolean(errors.name)} {...register("name")} />
              <p className="min-h-[1.1rem] text-xs text-destructive">{errors.name?.message ?? ""}</p>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="ws-description">Description (optional)</Label>
            <Textarea id="ws-description" placeholder="What's this workspace for?" rows={2} {...register("description")} />
          </div>

          <div className="space-y-1.5">
            <Label>Icon</Label>
            <div className="flex flex-wrap gap-1.5">
              {EMOJI_CHOICES.map((emoji) => (
                <button
                  type="button"
                  key={emoji}
                  onClick={() => setIcon(emoji)}
                  aria-pressed={icon === emoji}
                  className={cn(
                    "flex size-9 items-center justify-center rounded-lg border text-lg transition-colors hover:bg-muted",
                    icon === emoji && "border-primary bg-accent",
                  )}
                >
                  {emoji}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Theme color</Label>
            <div className="flex gap-2">
              {WORKSPACE_THEME_COLORS.map((color) => (
                <button
                  type="button"
                  key={color}
                  onClick={() => setThemeColor(color)}
                  aria-pressed={themeColor === color}
                  aria-label={`Theme color ${color}`}
                  className={cn(
                    "size-7 rounded-full ring-offset-2 ring-offset-popover transition-all",
                    themeColor === color && "ring-2 ring-foreground",
                  )}
                  style={{ backgroundColor: color }}
                />
              ))}
            </div>
          </div>

          {formError ? <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">{formError}</p> : null}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="aurora" loading={createWorkspace.isPending}>
              Create workspace
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
