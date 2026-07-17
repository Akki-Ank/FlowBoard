"use client";

import { useState } from "react";
import { MessageSquare, MoreHorizontal, Pin, SmilePlus, Trash2 } from "lucide-react";
import type { ChatMessageInfo } from "@flowboard/shared";
import { UserAvatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn, timeAgo } from "@/lib/utils";

const QUICK_REACTIONS = ["👍", "🎉", "❤️", "😂", "👀"];

interface MessageItemProps {
  message: ChatMessageInfo;
  isAuthor: boolean;
  canModerate: boolean;
  onReact: (emoji: string) => void;
  onTogglePin: () => void;
  onDelete: () => void;
  onOpenThread?: () => void;
  showThreadAction?: boolean;
}

export function MessageItem({
  message,
  isAuthor,
  canModerate,
  onReact,
  onTogglePin,
  onDelete,
  onOpenThread,
  showThreadAction = true,
}: MessageItemProps) {
  const [hovered, setHovered] = useState(false);

  return (
    <div
      className="group relative flex gap-3 rounded-lg px-2 py-2 hover:bg-muted/40"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <UserAvatar user={message.author} className="mt-0.5 size-8 shrink-0" />
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-2">
          <span className="text-sm font-semibold">{message.author.name}</span>
          <span className="text-[11px] text-muted-foreground">{timeAgo(message.createdAt)}</span>
          {message.pinned ? <Pin className="size-3 fill-current text-muted-foreground" /> : null}
        </div>
        <p className="whitespace-pre-wrap break-words text-sm">{message.body}</p>

        {message.reactions.length > 0 ? (
          <div className="mt-1.5 flex flex-wrap gap-1">
            {message.reactions.map((reaction) => (
              <button
                key={reaction.emoji}
                onClick={() => onReact(reaction.emoji)}
                className={cn(
                  "flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-xs transition-colors",
                  reaction.reactedByMe ? "border-primary bg-accent" : "hover:bg-muted",
                )}
              >
                <span>{reaction.emoji}</span>
                <span>{reaction.count}</span>
              </button>
            ))}
          </div>
        ) : null}

        {showThreadAction && message.replyCount > 0 ? (
          <button
            onClick={onOpenThread}
            className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-primary hover:underline"
          >
            <MessageSquare className="size-3" />
            {message.replyCount} {message.replyCount === 1 ? "reply" : "replies"}
          </button>
        ) : null}
      </div>

      {hovered ? (
        <div className="absolute right-2 top-1 flex items-center gap-0.5 rounded-lg border bg-card shadow-sm">
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="ghost" size="icon-sm" aria-label="Add reaction">
                <SmilePlus className="size-3.5" />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="flex w-auto gap-1 p-1.5">
              {QUICK_REACTIONS.map((emoji) => (
                <button
                  key={emoji}
                  onClick={() => onReact(emoji)}
                  className="rounded-md p-1.5 text-base transition-colors hover:bg-muted"
                >
                  {emoji}
                </button>
              ))}
            </PopoverContent>
          </Popover>
          {showThreadAction ? (
            <Button variant="ghost" size="icon-sm" aria-label="Reply in thread" onClick={onOpenThread}>
              <MessageSquare className="size-3.5" />
            </Button>
          ) : null}
          {isAuthor || canModerate ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon-sm" aria-label="More options">
                  <MoreHorizontal className="size-3.5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {canModerate ? (
                  <DropdownMenuItem onSelect={onTogglePin}>
                    <Pin className="size-4" />
                    {message.pinned ? "Unpin" : "Pin"}
                  </DropdownMenuItem>
                ) : null}
                <DropdownMenuItem destructive onSelect={onDelete}>
                  <Trash2 className="size-4" />
                  Delete
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
