"use client";

/**
 * The whiteboard. Dynamically imported with no SSR (docs/ARCHITECTURE.md §7)
 * so Konva never lands in the marketing/dashboard bundles.
 */
import { use, useRef, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { ArrowLeft, History, Layers, Loader2 } from "lucide-react";
import { can } from "@flowboard/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useBoard, useRenameBoard } from "@/hooks/use-boards";
import { useWorkspace } from "@/hooks/use-workspace";
import { useBoardSocket } from "@/hooks/use-board-socket";
import { useBoardShortcuts } from "@/hooks/use-board-shortcuts";
import { useCommentSocket } from "@/hooks/use-comments";
import { useBoardStore } from "@/stores/board-store";
import { BoardToolbar } from "@/components/board/toolbar";
import { PresenceBar } from "@/components/board/presence-bar";
import { LayersPanel } from "@/components/board/layers-panel";
import { CommentsLayer } from "@/components/board/comments-layer";
import { VersionHistoryPanel } from "@/components/board/version-history-panel";
import { ExportMenu } from "@/components/board/export-menu";

const CanvasStage = dynamic(() => import("@/components/board/canvas-stage").then((m) => m.CanvasStage), {
  ssr: false,
  loading: () => (
    <div className="flex flex-1 items-center justify-center">
      <Loader2 className="size-6 animate-spin text-muted-foreground" />
    </div>
  ),
});

export default function BoardPage({ params }: { params: Promise<{ boardId: string }> }) {
  const { boardId } = use(params);
  const { data: board } = useBoard(boardId);
  const { data: workspace } = useWorkspace(board?.workspaceId ?? "");
  const socket = useBoardSocket(boardId);
  const renameBoard = useRenameBoard(boardId);
  useCommentSocket(boardId);

  const [layersOpen, setLayersOpen] = useState(false);
  const [versionsOpen, setVersionsOpen] = useState(false);
  const [draftCommentPos, setDraftCommentPos] = useState<{ x: number; y: number } | null>(null);
  const [titleDraft, setTitleDraft] = useState<string | null>(null);
  const exportRef = useRef<(() => string | null) | null>(null);
  const viewport = useBoardStore((state) => state.viewport);

  useBoardShortcuts({ canEdit: Boolean(workspace && can(workspace.myRole, "canvas.edit")), sendOps: socket.sendOps, undo: socket.undo, redo: socket.redo });

  if (!board || !workspace) {
    return (
      <div className="flex h-full flex-1 items-center justify-center">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const canEdit = can(workspace.myRole, "canvas.edit");
  const canModerate = can(workspace.myRole, "chat.moderate");

  return (
    <div className="flex h-full flex-1 flex-col overflow-hidden">
      <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b px-3">
        <div className="flex min-w-0 items-center gap-2">
          <Button variant="ghost" size="icon" asChild>
            <Link href={`/w/${board.workspaceId}`} aria-label="Back to workspace">
              <ArrowLeft className="size-4" />
            </Link>
          </Button>
          {canEdit ? (
            <Input
              value={titleDraft ?? board.title}
              onChange={(e) => setTitleDraft(e.target.value)}
              onBlur={() => {
                const value = (titleDraft ?? "").trim();
                if (value && value !== board.title) renameBoard.mutate(value);
                setTitleDraft(null);
              }}
              onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
              className="h-8 w-56 border-none bg-transparent px-2 font-display text-base font-semibold shadow-none focus-visible:bg-muted"
            />
          ) : (
            <h1 className="truncate px-2 font-display text-base font-semibold">{board.title}</h1>
          )}
          {socket.status === "connecting" ? <Loader2 className="size-3.5 animate-spin text-muted-foreground" /> : null}
          {socket.status === "error" ? <span className="text-xs text-destructive">Connection lost — retrying…</span> : null}
        </div>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon-sm" title="Version history" aria-label="Version history" onClick={() => setVersionsOpen(true)}>
            <History className="size-4" />
          </Button>
          <ExportMenu boardId={boardId} title={board.title} getPngDataUrl={() => exportRef.current?.() ?? null} />
          <Button
            variant={layersOpen ? "secondary" : "ghost"}
            size="icon-sm"
            title="Layers"
            aria-label="Toggle layers panel"
            onClick={() => setLayersOpen((v) => !v)}
          >
            <Layers className="size-4" />
          </Button>
        </div>
      </header>

      <div className="relative flex flex-1 overflow-hidden">
        <div className="relative flex-1">
          <CanvasStage
            boardId={boardId}
            workspaceId={board.workspaceId}
            background={board.background}
            canEdit={canEdit}
            sendOps={socket.sendOps}
            sendCursor={socket.sendCursor}
            sendDrag={socket.sendDrag}
            sendSelection={socket.sendSelection}
            onPlaceComment={(x, y) => setDraftCommentPos({ x, y })}
            exportRef={exportRef}
          />
          <BoardToolbar canEdit={canEdit} onUndo={socket.undo} onRedo={socket.redo} />
          <PresenceBar />
          <CommentsLayer
            boardId={boardId}
            viewport={viewport}
            canModerate={canModerate}
            draftPosition={draftCommentPos}
            onCancelDraft={() => setDraftCommentPos(null)}
          />
        </div>
        {layersOpen ? <LayersPanel sendOps={socket.sendOps} /> : null}
      </div>

      <VersionHistoryPanel boardId={boardId} open={versionsOpen} onOpenChange={setVersionsOpen} />
    </div>
  );
}
