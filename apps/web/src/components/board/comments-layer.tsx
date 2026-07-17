"use client";

/**
 * Comment pins as an HTML overlay (not Konva) — threads need rich text,
 * scrolling, and focus management that are all free with real DOM nodes.
 * Positioned by projecting board coords through the current viewport.
 */
import { useEffect, useRef, useState } from "react";
import { Check, MessageCircle, Trash2 } from "lucide-react";
import type { BoardViewport } from "@/stores/board-store";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Textarea } from "@/components/ui/textarea";
import { cn, initials, timeAgo } from "@/lib/utils";
import {
  useComments,
  useCreateComment,
  useDeleteComment,
  useReplyComment,
  useSetCommentResolved,
} from "@/hooks/use-comments";
import { useAuthStore } from "@/stores/auth-store";

function toScreen(viewport: BoardViewport, x: number, y: number) {
  return { left: viewport.x + x * viewport.scale, top: viewport.y + y * viewport.scale };
}

export function CommentsLayer({
  boardId,
  viewport,
  canModerate,
  draftPosition,
  onCancelDraft,
}: {
  boardId: string;
  viewport: BoardViewport;
  canModerate: boolean;
  draftPosition: { x: number; y: number } | null;
  onCancelDraft: () => void;
}) {
  const { data: comments = [] } = useComments(boardId);
  const createComment = useCreateComment(boardId);

  return (
    <div className="pointer-events-none absolute inset-0 z-10">
      {comments
        .filter((c) => c.x !== null && c.y !== null)
        .map((comment) => (
          <CommentPin
            key={comment.id}
            boardId={boardId}
            comment={comment}
            position={toScreen(viewport, comment.x ?? 0, comment.y ?? 0)}
            canModerate={canModerate}
          />
        ))}

      {draftPosition ? (
        <Popover
          open
          onOpenChange={(open) => {
            if (!open) onCancelDraft();
          }}
        >
          <PopoverTrigger asChild>
            <button
              className="pointer-events-auto absolute flex size-7 -translate-x-1/2 -translate-y-full items-center justify-center rounded-full border-2 border-white bg-primary text-primary-foreground shadow-lg"
              style={toScreen(viewport, draftPosition.x, draftPosition.y)}
            >
              <MessageCircle className="size-4" />
            </button>
          </PopoverTrigger>
          <PopoverContent className="pointer-events-auto w-72" align="start">
            <NewCommentForm
              onSubmit={(body) => {
                createComment.mutate({ body, x: draftPosition.x, y: draftPosition.y });
                onCancelDraft();
              }}
              onCancel={onCancelDraft}
            />
          </PopoverContent>
        </Popover>
      ) : null}
    </div>
  );
}

function NewCommentForm({ onSubmit, onCancel }: { onSubmit: (body: string) => void; onCancel: () => void }) {
  const [body, setBody] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    textareaRef.current?.focus();
  }, []);

  return (
    <div className="space-y-2">
      <Textarea
        ref={textareaRef}
        placeholder="Leave a comment…"
        value={body}
        onChange={(e) => setBody(e.target.value)}
        className="min-h-16"
      />
      <div className="flex justify-end gap-2">
        <Button variant="ghost" size="sm" onClick={onCancel}>
          Cancel
        </Button>
        <Button size="sm" disabled={!body.trim()} onClick={() => body.trim() && onSubmit(body.trim())}>
          Comment
        </Button>
      </div>
    </div>
  );
}

function CommentPin({
  boardId,
  comment,
  position,
  canModerate,
}: {
  boardId: string;
  comment: import("@flowboard/shared").CommentInfo;
  position: { left: number; top: number };
  canModerate: boolean;
}) {
  const currentUserId = useAuthStore((state) => state.user?.id);
  const reply = useReplyComment(boardId);
  const setResolved = useSetCommentResolved(boardId);
  const deleteComment = useDeleteComment(boardId);
  const [replyBody, setReplyBody] = useState("");

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          className={cn(
            "pointer-events-auto flex size-7 -translate-x-1/2 -translate-y-full items-center justify-center rounded-full border-2 border-white text-xs font-semibold text-white shadow-lg",
            comment.resolved ? "bg-muted-foreground" : "bg-amber-500",
          )}
          style={position}
        >
          {comment.resolved ? <Check className="size-3.5" /> : comment.replies.length + 1}
        </button>
      </PopoverTrigger>
      <PopoverContent className="pointer-events-auto w-80 space-y-3" align="start">
        <CommentEntry
          author={comment.author}
          body={comment.body}
          createdAt={comment.createdAt}
          canDelete={comment.author.id === currentUserId || canModerate}
          onDelete={() => deleteComment.mutate(comment.id)}
        />
        {comment.replies.map((r) => (
          <CommentEntry key={r.id} author={r.author} body={r.body} createdAt={r.createdAt} canDelete={false} />
        ))}
        <div className="flex items-center justify-between gap-2 border-t pt-2">
          <Button variant="ghost" size="sm" onClick={() => setResolved.mutate({ commentId: comment.id, resolved: !comment.resolved })}>
            {comment.resolved ? "Reopen" : "Resolve"}
          </Button>
        </div>
        <div className="flex gap-2">
          <Textarea
            placeholder="Reply…"
            value={replyBody}
            onChange={(e) => setReplyBody(e.target.value)}
            className="min-h-10 flex-1"
          />
          <Button
            size="sm"
            disabled={!replyBody.trim()}
            onClick={() => {
              reply.mutate({ commentId: comment.id, body: replyBody.trim() });
              setReplyBody("");
            }}
          >
            Send
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}

function CommentEntry({
  author,
  body,
  createdAt,
  canDelete,
  onDelete,
}: {
  author: { name: string; avatarUrl: string | null };
  body: string;
  createdAt: string;
  canDelete: boolean;
  onDelete?: () => void;
}) {
  return (
    <div className="flex gap-2">
      <Avatar className="size-6">
        {author.avatarUrl ? <AvatarImage src={author.avatarUrl} alt={author.name} /> : null}
        <AvatarFallback className="text-[10px]">{initials(author.name)}</AvatarFallback>
      </Avatar>
      <div className="flex-1">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-medium">{author.name}</p>
          <span className="text-[10px] text-muted-foreground">{timeAgo(createdAt)}</span>
        </div>
        <p className="text-sm">{body}</p>
      </div>
      {canDelete && onDelete ? (
        <Button variant="ghost" size="icon-sm" className="size-6 shrink-0" onClick={onDelete}>
          <Trash2 className="size-3.5" />
        </Button>
      ) : null}
    </div>
  );
}
