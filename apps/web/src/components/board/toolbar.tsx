"use client";

import {
  ArrowRight,
  Circle,
  Diamond,
  Eraser,
  Frame as FrameIcon,
  Hand,
  Highlighter,
  Image as ImageIcon,
  MessageSquarePlus,
  Minus,
  MousePointer2,
  Pencil,
  Redo2,
  Smile,
  Spline,
  Square,
  StickyNote,
  Table as TableIcon,
  Triangle,
  Type,
  Undo2,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { ZOOM } from "@flowboard/shared";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { useBoardStore, type BoardTool } from "@/stores/board-store";
import { cn } from "@/utils";
import { StylePopover } from "./style-popover";

interface ToolButton {
  tool: BoardTool;
  icon: typeof MousePointer2;
  label: string;
}

const PRIMARY_TOOLS: ToolButton[] = [
  { tool: "select", icon: MousePointer2, label: "Select (V)" },
  { tool: "pan", icon: Hand, label: "Pan (H)" },
  { tool: "eraser", icon: Eraser, label: "Eraser (E)" },
];

const SHAPE_TOOLS: ToolButton[] = [
  { tool: "RECT", icon: Square, label: "Rectangle (R)" },
  { tool: "ELLIPSE", icon: Circle, label: "Ellipse (O)" },
  { tool: "DIAMOND", icon: Diamond, label: "Diamond" },
  { tool: "TRIANGLE", icon: Triangle, label: "Triangle" },
  { tool: "FRAME", icon: FrameIcon, label: "Frame (F)" },
];

const LINE_TOOLS: ToolButton[] = [
  { tool: "LINE", icon: Minus, label: "Line" },
  { tool: "ARROW", icon: ArrowRight, label: "Arrow (A)" },
  { tool: "CONNECTOR", icon: Spline, label: "Connector" },
];

const DRAW_TOOLS: ToolButton[] = [
  { tool: "PEN", icon: Pencil, label: "Pen (P)" },
  { tool: "HIGHLIGHTER", icon: Highlighter, label: "Highlighter" },
];

const CONTENT_TOOLS: ToolButton[] = [
  { tool: "STICKY", icon: StickyNote, label: "Sticky note (S)" },
  { tool: "TEXT", icon: Type, label: "Text (T)" },
  { tool: "IMAGE", icon: ImageIcon, label: "Image" },
  { tool: "TABLE", icon: TableIcon, label: "Table" },
  { tool: "EMOJI", icon: Smile, label: "Emoji" },
];

function ToolButtonGroup({ tools }: { tools: ToolButton[] }) {
  const tool = useBoardStore((state) => state.tool);
  const setTool = useBoardStore((state) => state.setTool);
  return (
    <div className="flex items-center gap-0.5">
      {tools.map(({ tool: t, icon: Icon, label }) => (
        <Button
          key={t}
          variant={tool === t ? "secondary" : "ghost"}
          size="icon-sm"
          title={label}
          aria-label={label}
          onClick={() => setTool(t)}
        >
          <Icon className="size-4" />
        </Button>
      ))}
    </div>
  );
}

export function BoardToolbar({
  canEdit,
  onUndo,
  onRedo,
}: {
  canEdit: boolean;
  onUndo: () => void;
  onRedo: () => void;
}) {
  const viewport = useBoardStore((state) => state.viewport);
  const setViewport = useBoardStore((state) => state.setViewport);
  const setTool = useBoardStore((state) => state.setTool);
  const tool = useBoardStore((state) => state.tool);
  const canUndo = useBoardStore((state) => state.past.length > 0);
  const canRedo = useBoardStore((state) => state.future.length > 0);

  const zoom = (factor: number) =>
    setViewport({ scale: Math.min(ZOOM.max, Math.max(ZOOM.min, viewport.scale * factor)) });

  return (
    <div className="pointer-events-none absolute inset-x-0 top-3 z-10 flex justify-center">
      <div className="pointer-events-auto flex items-center gap-1 rounded-xl border bg-card/95 p-1.5 shadow-lg backdrop-blur">
        <ToolButtonGroup tools={PRIMARY_TOOLS} />
        {canEdit ? (
          <>
            <Separator orientation="vertical" className="mx-1 h-6" />
            <ToolButtonGroup tools={SHAPE_TOOLS} />
            <Separator orientation="vertical" className="mx-1 h-6" />
            <ToolButtonGroup tools={LINE_TOOLS} />
            <Separator orientation="vertical" className="mx-1 h-6" />
            <ToolButtonGroup tools={DRAW_TOOLS} />
            <Separator orientation="vertical" className="mx-1 h-6" />
            <ToolButtonGroup tools={CONTENT_TOOLS} />
            <Separator orientation="vertical" className="mx-1 h-6" />
            <StylePopover />
          </>
        ) : null}
        <Separator orientation="vertical" className="mx-1 h-6" />
        <Button
          variant="ghost"
          size="icon-sm"
          title="Add comment (C)"
          aria-label="Add comment"
          onClick={() => (tool === "comment" ? setTool("select") : setTool("comment"))}
          className={cn(tool === "comment" && "bg-secondary")}
        >
          <MessageSquarePlus className="size-4" />
        </Button>
        <Separator orientation="vertical" className="mx-1 h-6" />
        <Button variant="ghost" size="icon-sm" title="Undo (Ctrl+Z)" disabled={!canUndo} onClick={onUndo}>
          <Undo2 className="size-4" />
        </Button>
        <Button variant="ghost" size="icon-sm" title="Redo (Ctrl+Shift+Z)" disabled={!canRedo} onClick={onRedo}>
          <Redo2 className="size-4" />
        </Button>
        <Separator orientation="vertical" className="mx-1 h-6" />
        <Button variant="ghost" size="icon-sm" title="Zoom out" onClick={() => zoom(1 / ZOOM.step)}>
          <ZoomOut className="size-4" />
        </Button>
        <span className="w-10 text-center text-xs tabular-nums text-muted-foreground">
          {Math.round(viewport.scale * 100)}%
        </span>
        <Button variant="ghost" size="icon-sm" title="Zoom in" onClick={() => zoom(ZOOM.step)}>
          <ZoomIn className="size-4" />
        </Button>
      </div>
    </div>
  );
}
