"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Archive, ArchiveRestore, MoreHorizontal, Star, Trash2 } from "lucide-react";
import type { WorkspaceSummary } from "@flowboard/shared";
import { UserAvatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn, timeAgo } from "@/lib/utils";
import { useToggleArchive, useToggleFavorite, useTogglePin, useTrashWorkspace } from "@/hooks/use-workspaces";

const PIN_ICON_PATH = "M16 3l5 5-5.5 5.5L17 16l-5 5-1-5-5.5.5L11 11 6 6l5-1 3-2z";

export function WorkspaceCard({ workspace, index }: { workspace: WorkspaceSummary; index: number }) {
  const togglePin = useTogglePin();
  const toggleFavorite = useToggleFavorite();
  const toggleArchive = useToggleArchive();
  const trashWorkspace = useTrashWorkspace();

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: Math.min(index, 8) * 0.04, ease: [0.22, 1, 0.36, 1] }}
      className="group relative"
    >
      <Link
        href={`/w/${workspace.id}`}
        className="block rounded-2xl border bg-card shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[var(--shadow-soft)]"
      >
        <div
          className="h-16 rounded-t-2xl"
          style={{ background: `linear-gradient(120deg, ${workspace.themeColor}, ${workspace.themeColor}55)` }}
        />
        <div className="p-4">
          <div className="-mt-9 mb-2 flex items-end justify-between">
            <span className="flex size-12 items-center justify-center rounded-xl border-4 border-card bg-card text-2xl shadow-sm">
              {workspace.icon}
            </span>
            <div className="flex gap-1 opacity-0 transition-opacity group-hover:opacity-100">
              {workspace.pinned ? (
                <svg viewBox="0 0 24 24" className="size-4 fill-primary text-primary">
                  <path d={PIN_ICON_PATH} />
                </svg>
              ) : null}
              {workspace.favorited ? <Star className="size-4 fill-warm text-warm" /> : null}
            </div>
          </div>

          <h3 className="truncate font-display font-semibold">{workspace.name}</h3>
          <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">
            {workspace.description || `${workspace.boardCount} board${workspace.boardCount === 1 ? "" : "s"}`}
          </p>

          <div className="mt-3 flex items-center justify-between">
            <div className="flex -space-x-2">
              {workspace.memberPreview.slice(0, 4).map((member) => (
                <UserAvatar key={member.id} user={member} className="size-6 border-2 border-card" />
              ))}
              {workspace.memberCount > 4 ? (
                <span className="flex size-6 items-center justify-center rounded-full border-2 border-card bg-muted text-[9px] font-medium">
                  +{workspace.memberCount - 4}
                </span>
              ) : null}
            </div>
            <span className="text-[11px] text-muted-foreground">{timeAgo(workspace.lastActivityAt)}</span>
          </div>
        </div>
      </Link>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="secondary"
            size="icon-sm"
            className={cn(
              "absolute right-2 top-2 opacity-0 shadow-sm transition-opacity group-hover:opacity-100 data-[state=open]:opacity-100",
            )}
            onClick={(event) => event.preventDefault()}
            aria-label={`Options for ${workspace.name}`}
          >
            <MoreHorizontal className="size-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" onClick={(event) => event.preventDefault()}>
          <DropdownMenuItem onSelect={() => togglePin.mutate(workspace.id)}>
            <svg viewBox="0 0 24 24" className={cn("size-4", workspace.pinned && "fill-current")}>
              <path d={PIN_ICON_PATH} />
            </svg>
            {workspace.pinned ? "Unpin" : "Pin"}
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => toggleFavorite.mutate(workspace.id)}>
            <Star className={cn("size-4", workspace.favorited && "fill-current")} />
            {workspace.favorited ? "Remove favorite" : "Favorite"}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => toggleArchive.mutate(workspace.id)}>
            {workspace.archived ? <ArchiveRestore className="size-4" /> : <Archive className="size-4" />}
            {workspace.archived ? "Unarchive" : "Archive"}
          </DropdownMenuItem>
          <DropdownMenuItem destructive onSelect={() => trashWorkspace.mutate(workspace.id)}>
            <Trash2 className="size-4" />
            Move to trash
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </motion.div>
  );
}
