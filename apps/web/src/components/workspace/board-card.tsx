"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Copy, MoreHorizontal, Trash2 } from "lucide-react";
import type { BoardSummary } from "@flowboard/shared";
import { UserAvatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { timeAgo } from "@/lib/utils";

interface BoardCardProps {
  board: BoardSummary;
  index: number;
  canEdit: boolean;
  onDuplicate: (boardId: string) => void;
  onDelete: (boardId: string) => void;
}

export function BoardCard({ board, index, canEdit, onDuplicate, onDelete }: BoardCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: Math.min(index, 8) * 0.04, ease: [0.22, 1, 0.36, 1] }}
      className="group relative"
    >
      <Link
        href={`/b/${board.id}`}
        className="block overflow-hidden rounded-2xl border bg-card shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[var(--shadow-soft)]"
      >
        <div className="flex h-32 items-center justify-center bg-[radial-gradient(circle_at_30%_20%,var(--color-accent),transparent_70%)] bg-muted/50">
          {board.thumbnailUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- board thumbnails are opaque data/CDN urls generated at export time, not a fixed asset set
            <img src={board.thumbnailUrl} alt="" className="size-full object-cover" />
          ) : (
            <span className="text-3xl">{board.icon ?? "🗂️"}</span>
          )}
        </div>
        <div className="p-3.5">
          <h3 className="truncate text-sm font-semibold">{board.title}</h3>
          <div className="mt-2 flex items-center justify-between">
            {board.createdBy ? <UserAvatar user={board.createdBy} className="size-5" /> : <span />}
            <span className="text-[11px] text-muted-foreground">{timeAgo(board.lastEditedAt)}</span>
          </div>
        </div>
      </Link>

      {canEdit ? (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="secondary"
              size="icon-sm"
              className="absolute right-2 top-2 opacity-0 shadow-sm transition-opacity group-hover:opacity-100 data-[state=open]:opacity-100"
              onClick={(event) => event.preventDefault()}
              aria-label={`Options for ${board.title}`}
            >
              <MoreHorizontal className="size-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={() => onDuplicate(board.id)}>
              <Copy className="size-4" />
              Duplicate
            </DropdownMenuItem>
            <DropdownMenuItem destructive onSelect={() => onDelete(board.id)}>
              <Trash2 className="size-4" />
              Move to trash
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ) : null}
    </motion.div>
  );
}
